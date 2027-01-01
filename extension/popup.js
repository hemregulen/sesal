import { parseLinks, videoId } from './links.js';

const $ = selector => document.querySelector(selector);
const links = $('#links');
const storage = chrome.storage.local;
const host = 'com.hemregulen.sesal';
let quality = 192;
let hostError = '';

function notice(message = hostError) {
  $('#notice').textContent = message;
  $('#notice').hidden = !message;
}

async function native(type) {
  try {
    const result = await chrome.runtime.sendNativeMessage(host, { type });
    hostError = result.error || '';
    if (result.folder) $('#open').title = result.folder;
  } catch {
    hostError = 'SesAl yardımcısına ulaşılamadı. Kur.bat dosyasını çalıştır.';
  }
  notice();
  return !hostError;
}

async function action(message) {
  const reply = await chrome.runtime.sendMessage(message);
  notice(reply.error);
  return reply.ok;
}

function changed() {
  const { ids, duplicates, invalid } = parseLinks(links.value);
  const count = [ids.length + ' video'];
  if (duplicates) count.push(duplicates + ' tekrar');
  if (invalid) count.push(invalid + ' geçersiz');
  $('#count').textContent = count.join(' · ');
  $('#reset').hidden = !links.value;
  $('#start span').textContent = ids.length > 1 ? ids.length + ' videoyu MP3 olarak indir' : 'MP3 olarak indir';
  storage.set({ draft: links.value });
  notice();
}

function choose(value) {
  quality = value;
  for (const button of document.querySelectorAll('.quality button')) {
    button.setAttribute('aria-pressed', Number(button.textContent) === quality);
  }
}

function render(queue) {
  $('#total').textContent = queue.length;
  $('#empty').hidden = !!queue.length;
  $('#clear').hidden = !queue.some(q => ['done','error'].includes(q.state));
  const list = $('ol');
  const previous = new Map(Array.from(list.children, li => [li.dataset.id, li]));
  for (const row of queue) {
    let li = previous.get(row.id);
    previous.delete(row.id);
    if (!li) {
      li = $('template').content.firstElementChild.cloneNode(true);
      li.dataset.id = row.id;
      li.querySelector('.retry').onclick = () => action({ type: 'retry', id: row.id });
      li.querySelector('.remove').onclick = () => action({ type: 'remove', id: row.id });
      list.append(li);
    }
    li.className = row.state;
    const title = li.querySelector('b');
    title.title = title.textContent = row.filename || row.title || 'youtu.be/' + row.id;
    const progress = li.querySelector('progress');
    progress.hidden = row.state !== 'running';
    if (row.percent > 0) progress.value = row.percent;
    else progress.removeAttribute('value');
    const status = {
      waiting: 'Sırada', done: 'Kaydedildi', error: row.error,
      running: row.stopping ? 'Durduruluyor…' : row.percent >= 100 ? 'MP3’e dönüştürülüyor…'
        : row.percent ? '%' + row.percent + ' indirildi' : 'Hazırlanıyor…'
    };
    li.querySelector('small').textContent = status[row.state] + ' · ' + row.quality + ' kbps';
    li.querySelector('.retry').hidden = row.state !== 'error';
    li.querySelector('.remove').disabled = !!row.stopping;
  }
  for (const li of previous.values()) li.remove();
}

const saved = await storage.get(['draft', 'quality', 'queue']);
links.value = saved.draft || '';
choose(saved.quality || 192);
changed();
render(saved.queue || []);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.queue) render(changes.queue.newValue || []);
});
links.disabled = false;
$('#start').disabled = false;
native('ping');

links.oninput = changed;
$('#reset').onclick = () => { links.value = ''; changed(); links.focus(); };
$('#open').onclick = () => native('open');
$('#clear').onclick = () => action({ type: 'clear' });
$('#tab').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const id = videoId(tab?.url);
  if (!id) return notice('Bir YouTube videosu açıp eklenti simgesine tıkla veya bağlantıyı yapıştır.');
  if (parseLinks(links.value).ids.includes(id)) return notice('Bu video zaten listede.');
  links.value = (links.value.trim() + '\nhttps://youtu.be/' + id).trim();
  changed();
  links.scrollTop = links.scrollHeight;
};
for (const button of document.querySelectorAll('.quality button')) {
  button.onclick = () => { choose(Number(button.textContent)); storage.set({ quality }); };
}
$('#start').onclick = async () => {
  const draft = links.value;
  const { ids, invalid } = parseLinks(draft);
  if (!ids.length) return notice('En az bir geçerli YouTube video bağlantısı ekle.');
  if (invalid) return notice('Geçersiz bağlantıları düzelt veya listeden sil.');
  $('#start').disabled = true;
  try {
    if (!await native('ping')) return;
    if (await action({ type: 'add', ids, quality }) && links.value === draft) {
      links.value = '';
      changed();
    }
  } finally {
    $('#start').disabled = false;
  }
};
