import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseLinks, videoId } from '../extension/links.js';
import { argumentsFor, parseLine } from '../host/host.mjs';

const id = 'testaudiO_1';
test('video biçimleri, karışık ayraçlar ve tekrarlar', () => {
  assert.deepEqual(parseLinks('https://youtu.be/testaudiO_1?si=xyz,\nhttps://music.youtube.com/watch?v=testaudiO_1&list=xx https://m.youtube.com/shorts/tEst-udio_2;bozuk'),
    { ids: [id, 'tEst-udio_2'], duplicates: 1, invalid: 1 });
  for (const url of ['www.youtube.com/embed/', 'https://youtube.com/live/', 'youtube-nocookie.com/embed/']) {
    assert.equal(videoId(url + id), id);
  }
});
test('sahte alan adları, kanal, liste ve geçersiz video kimliği reddedilir', () => {
  for (const url of ['https://youtube.com.evil.com/watch?v=' + id, 'https://youtube.com@evil.test/watch?v=' + id,
      'https://youtu.be/a', 'https://youtube.com/playlist?list=' + id, 'https://youtube.com/@' + id,
      'https://youtu.be/' + id + '/foo', 'javascript:alert(1)']) assert.equal(videoId(url), null);
});
test('yerel yardımcı yalnızca standart YouTube URL’si ve sabit bit hızlarını kullanır', () => {
  for (const rate of [128, 192, 320]) {
    const args = argumentsFor(id, rate, '/tmp/ş');
    assert.equal(args.at(-1), 'https://www.youtube.com/watch?v=' + id);
    assert.equal(args[args.indexOf('--audio-quality') + 1], rate + 'K');
    assert.ok(args.includes('--no-playlist'));
  }
  assert.throws(() => argumentsFor('--exec calc', 192, '.'));
  assert.throws(() => argumentsFor(id, '192K', '.'));
});
test('ilerleme, başlık ve çıktı dosyası', () => {
  assert.equal(parseLine('PERCENT   84.3%').percent, 84);
  assert.equal(parseLine('TITLE "T\\u00fcrk\\u00e7e"').title, 'Türkçe');
  assert.equal(parseLine('FILE "test.mp3"').path, 'test.mp3');
});
test('Chrome eklenti kimliği kurulum ve yardımcıyla eşleşir', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const { key } = JSON.parse(read('extension/manifest.json'));
  const extensionId = createHash('sha256').update(Buffer.from(key,'base64')).digest('hex')
    .slice(0,32).replace(/./g, n => String.fromCharCode(97 + parseInt(n,16)));
  for (const path of ['setup/install.ps1','host/host.mjs']) assert.ok(read(path).includes(extensionId));
});
