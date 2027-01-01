// Run on a clean, disposable Windows runner after setup/install.ps1 -NoLaunch.
// Use a temporary copy of the host with offline, silent audio fixtures.
const { chromium } = require('playwright-core');
const { join } = require('node:path');
const { writeFileSync, readFileSync, mkdtempSync, rmSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

const base = join(process.env.LOCALAPPDATA,'SesAl');
const tools = join(base,'tools');
const temp = mkdtempSync(join(tmpdir(),'SesAl test-'));
const helper = join(tools,'host.mjs');
const config = join(tools,'config.json');
const source = readFileSync(helper,'utf8');
const previous = readFileSync(config);
const ids = ['testaudiO_1','testaudiO_2'];

async function check() {
  const sample = join(temp, 'silent.m4a');
  execFileSync(join(tools,'ffmpeg.exe'),['-loglevel','error','-f','lavfi','-i','anullsrc','-t','2','-c:a','aac',sample]);
  for (const id of ids) {
    writeFileSync(join(temp,id+'.json'),JSON.stringify({
      id, title:'Sessiz örnek', extractor:'generic', extractor_key:'Generic', webpage_url:'https://example.com',
      url:pathToFileURL(sample).href, ext:'m4a', acodec:'aac', vcodec:'none'
    }));
  }
  writeFileSync(config,JSON.stringify({ folder:temp }));
  writeFileSync(helper,source.replace('child = spawn(binary', `
    args.splice(-2,2,'--enable-file-urls','--load-info-json',join(folder,msg.id+'.json'));
    child = spawn(binary`));
  const context = await chromium.launchPersistentContext(join(temp,'profile'),{
    ignoreDefaultArgs:['--disable-extensions'], headless:true, executablePath:join(base,'chrome-win64','chrome.exe'),
    args:['--load-extension='+join(base,'extension')]
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', console.error);
    await page.goto('chrome-extension://mcleddebpabenkjckhpcdmmofailbacc/popup.html');
    page.on('console', msg => console.log(msg.text()));
    await page.waitForSelector('#links:enabled');
    const response = await page.evaluate(() => chrome.runtime.sendNativeMessage('com.hemregulen.sesal', {type:'ping'}));
    assert.equal(response.type, 'ready');
    await page.fill('#links',ids.map(id=>'https://youtu.be/'+id).join('\n'));
    assert.equal(await page.locator('#count').innerText(), '2 video');
    await page.click('#start');
    try {
      await page.waitForFunction(()=>document.querySelectorAll('.done').length===2 || document.querySelector('.error'), null, { timeout:60000 });
    } finally {
      console.log(await page.locator('body').innerText());
      console.log(await page.evaluate(()=>chrome.storage.local.get(null)));
    }
    assert.equal(await page.locator('.done').count(), 2);
    for (const filename of await page.locator('.done b').allTextContents()) {
      const info = execFileSync(join(tools,'ffprobe.exe'),['-v','error','-show_streams','-of','json',join(temp,filename)]);
      const audio = JSON.parse(info).streams[0];
      assert.equal(audio.codec_name,'mp3');
      assert.equal(Number(audio.bit_rate),192000);
    }
  } finally { await context.close(); }
}
check().finally(() => {
  writeFileSync(helper,source);
  writeFileSync(config,previous);
  rmSync(temp,{force:true,recursive:true,maxRetries:3});
});
