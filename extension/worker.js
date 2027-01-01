import { isVideo, qualities } from './links.js';

const host = 'com.hemregulen.sesal';
const store = chrome.storage.local;
const pending = row => ['waiting', 'running'].includes(row.state);
const missing = 'SesAl yardımcısına ulaşılamadı. Kur.bat dosyasını çalıştır.';
let queue = [];
let port;
let serial = store.get('queue').then(({ queue: saved }) => {
  queue = (saved || []).filter(q => !q.stopping);
  for (const row of queue) {
    if (row.state === 'running') row.state = 'waiting';
  }
  return update();
});

// Only the service worker mutates the queue. Keep each transition in order.
function schedule(fn) {
  const result = serial.then(fn);
  serial = result.catch(console.error);
  return result;
}

async function update() {
  const next = !port && queue.find(row => row.state === 'waiting');
  if (next) Object.assign(next, { state: 'running', percent: 0 });
  const count = queue.filter(pending).length;
  await store.set({ queue });
  await chrome.action.setBadgeText({ text: count ? String(count) : '' });
  if (next) run(next);
}

function run(row) {
  const connection = port = chrome.runtime.connectNative(host);
  connection.onMessage.addListener(msg => schedule(async () => {
    if (connection !== port) return;
    if (msg.type === 'progress') {
      if (msg.title) row.title = msg.title;
      if (Number.isFinite(msg.percent)) row.percent = msg.percent;
      await store.set({ queue });
      return;
    }
    if (row.stopping) {
      queue = queue.filter(q => q !== row);
    } else if (msg.type === 'done') {
      Object.assign(row, { state: 'done', filename: msg.filename, percent: 100 });
    } else {
      Object.assign(row, { state: 'error', error: msg.error || 'İndirme tamamlanamadı.' });
    }
    port = null;
    connection.disconnect();
    await update();
  }));
  connection.onDisconnect.addListener(() => {
    const failed = chrome.runtime.lastError;
    schedule(async () => {
      if (connection !== port) return;
      port = null;
      for (const item of queue.filter(pending)) {
        item.state = 'error';
        item.error = failed ? missing : 'Bağlantı kesildi. Tekrar dene.';
      }
      await update();
    });
  });
  connection.postMessage({ type: 'download', id: row.id, quality: row.quality });
}

async function handle(msg) {
  if (msg.type === 'add') {
    if (!qualities.includes(msg.quality) || !Array.isArray(msg.ids) || !msg.ids.every(isVideo)) {
      throw new Error('Bağlantıları ve ses kalitesini kontrol et.');
    }
    const ids = [...new Set(msg.ids)].filter(id => !queue.some(q => pending(q) && q.id === id));
    if (!ids.length) throw new Error('Bu videolar zaten sırada.');
    if (queue.filter(pending).length + ids.length > 100) throw new Error('Aynı anda en fazla 100 video sıraya eklenebilir.');
    queue = queue.filter(q => pending(q) || !ids.includes(q.id)).slice(-200);
    for (const id of ids) queue.push({ id, quality: msg.quality, state: 'waiting' });
  } else if (msg.type === 'clear') {
    queue = queue.filter(pending);
  } else {
    const row = queue.find(q => q.id === msg.id);
    if (!row) return;
    if (msg.type === 'retry' && row.state === 'error') {
      if (queue.filter(pending).length >= 100) throw new Error('Kuyruk dolu.');
      Object.assign(row, { state: 'waiting', error: '', percent: 0 });
    } else if (msg.type === 'remove') {
      if (row.state === 'running') {
        port.postMessage({ type: 'cancel' });
        row.stopping = true;
        await store.set({ queue });
        return;
      }
      queue = queue.filter(q => q !== row);
    }
  }
  await update();
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  schedule(() => handle(msg)).then(() => reply({ ok: true }), e => reply({ error: e.message }));
  return true;
});
