import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, mkdirSync, statSync } from 'node:fs';
import { basename, join, resolve, dirname } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const win = process.platform === 'win32';
const root = import.meta.dirname;
const binary = name => join(root, win ? name + '.exe' : name);
const origin = 'chrome-extension://mcleddebpabenkjckhpcdmmofailbacc/';

export function argumentsFor(id, quality, folder) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(id) || ![128, 192, 320].includes(quality)) {
    throw new Error('Geçersiz video veya ses kalitesi.');
  }
  return [
    '--ignore-config', '--no-plugin-dirs', '--no-remote-components', '--no-js-runtimes',
    '--js-runtimes', 'node:' + process.execPath, '--ffmpeg-location', root,
    '--no-playlist', '--no-overwrites', '--windows-filenames', '--no-simulate',
    '--match-filters', '!is_live', '--socket-timeout', '20', '--retries', '3',
    '--encoding', 'utf-8', '--no-colors', '--newline', '--progress', '--progress-delta', '0.4',
    '--print', 'before_dl:TITLE %(title)j',
    '--progress-template', 'download:PERCENT %(progress._percent_str)s',
    '--print', 'after_move:FILE %(filepath)j',
    '--format', 'bestaudio/best', '--extract-audio', '--audio-format', 'mp3',
    '--audio-quality', quality + 'K', '--paths', folder,
    '--output', '%(title).92B [%(id)s] (' + quality + 'k).%(ext)s',
    '--', 'https://www.youtube.com/watch?v=' + id
  ];
}

export function parseLine(line) {
  if (line.startsWith('TITLE ')) return { type: 'progress', title: JSON.parse(line.slice(6)) };
  if (line.startsWith('FILE ')) return { type: 'file', path: JSON.parse(line.slice(5)) };
  const match = line.match(/^PERCENT\s+([\d.]+)%/);
  if (match) return { type: 'progress', percent: Math.min(100, Math.round(Number(match[1]))) };
}

function explain(log) {
  if (/private video|video unavailable|removed by/i.test(log)) return 'Video gizli, kaldırılmış veya kullanılamıyor.';
  if (/sign in|login|age.restricted|confirm your age/i.test(log)) return 'YouTube doğrulama veya oturum açma istiyor.';
  if (/403|429|forbidden|too many requests/i.test(log)) return 'YouTube isteği reddetti. Daha sonra tekrar dene.';
  if (/ffmpeg|ffprobe|postprocessing/i.test(log)) return 'MP3 dönüştürülemedi. FFmpeg kurulumunu kontrol et.';
  if (/permission denied|access is denied|no space left/i.test(log)) return 'Klasör izinlerini ve boş disk alanını kontrol et.';
  if (/timed out|network|resolve|connection/i.test(log)) return 'Bağlantı hatası. İnterneti kontrol et.';
  return 'Video indirilemedi. Canlı yayınları ve erişim kısıtlı videoları kontrol et.';
}

function send(message) {
  const data = Buffer.from(JSON.stringify(message));
  const header = Buffer.alloc(4);
  header.writeUInt32LE(data.length);
  process.stdout.write(Buffer.concat([header, data]));
}

let child, cancelled = false;

function stop() {
  if (!child?.pid || child.exitCode !== null || cancelled) return;
  cancelled = true;
  if (win) {
    spawnSync(join(process.env.SystemRoot, 'System32', 'taskkill.exe'), ['/PID', String(child.pid), '/T', '/F'],
      { windowsHide: true, stdio: 'ignore' });
  } else {
    try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already closed */ }
  }
}

function handle(msg) {
  if (msg.type === 'cancel') return stop();
  if (child) return;
  const { folder } = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
  if (msg.type === 'ping') {
    if (!['yt-dlp', 'ffmpeg', 'ffprobe'].every(name => existsSync(binary(name)))) {
      throw new Error('Eksik araçlar var. Kur.bat dosyasını yeniden çalıştır.');
    }
    return send({ type: 'ready', folder });
  }
  mkdirSync(folder, { recursive: true });
  if (msg.type === 'open') {
    const explorer = spawn(win ? join(process.env.SystemRoot, 'explorer.exe') : '/usr/bin/open',
      [folder], { stdio: 'ignore', windowsHide: true });
    explorer.once('error', () => send({ type: 'error', error: 'Klasör açılamadı.' }));
    explorer.once('spawn', () => { explorer.unref(); send({ type: 'opened' }); });
    return;
  }
  if (msg.type !== 'download') throw new Error('Geçersiz istek.');
  const args = argumentsFor(msg.id, msg.quality, folder);
  child = spawn(binary('yt-dlp'), args, {
    cwd: root, windowsHide: true, detached: !win, stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '', file;
  child.once('error', () => { log = 'Executable missing'; });
  child.stderr.setEncoding('utf8').on('data', chunk => { log = (log + chunk).slice(-4096); });
  createInterface({ input: child.stdout }).on('line', line => {
    try {
      const event = parseLine(line);
      if (event?.type === 'file') file = event.path;
      else if (event) send(event);
    } catch { /* Ignore unrelated tool output. */ }
  });
  child.once('close', code => {
    if (cancelled) return send({ type: 'cancelled' });
    if (code === 0 && file?.endsWith('.mp3') && dirname(resolve(file)) === resolve(folder)
        && statSync(file, { throwIfNoEntry: false })?.size > 0) {
      send({ type: 'done', filename: basename(file) });
    } else {
      send({ type: 'error', error: explain(log) });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] !== origin) process.exit(1);
  let buffer = Buffer.alloc(0);
  process.stdin.on('data', chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 4) {
      const size = buffer.readUInt32LE(0);
      if (size > 4096) { stop(); process.exit(1); }
      if (buffer.length < size + 4) break;
      const data = buffer.subarray(4, 4 + size);
      buffer = buffer.subarray(size + 4);
      try { handle(JSON.parse(data.toString('utf8'))); }
      catch (e) { send({ type: 'error', error: e.code ? 'Kurulumu ve klasör izinlerini kontrol et.' : e.message }); }
    }
  });
  process.stdin.once('end', stop);
  process.stdout.once('error', stop);
}
