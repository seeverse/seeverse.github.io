/* PLAYWRIGHT_MODULE and BROWSER_EXE may be set for a preinstalled browser. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {strict: assert} = require('node:assert');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const dir = process.env.SCREEN_DIR;
const live = process.argv[2];
const types = {'.html':'text/html', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml'};

async function serve() {
  const server = http.createServer((req,res) => {
    const name = req.url === '/' ? '/index.html' : req.url;
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + path.sep) || !types[path.extname(file)] || !fs.existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Content-Type',types[path.extname(file)]);
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  return server;
}

async function exercise(browser, url, width, height, phone) {
  const ctx = await browser.newContext({viewport:{width,height}, isMobile:phone, hasTouch:phone});
  const p = await ctx.newPage();
  const errors = [], requests = [];
  p.setDefaultTimeout(10000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  p.on('request', r => requests.push([r.method(), r.url()]));
  const key = id => p.locator('#'+id);
  const shot = async name => {
    if(dir) await p.screenshot({animations:'disabled',path:path.join(dir, (live?'live-':'local-')+width+'-'+name+'.png')});
  };
  try {
    await p.goto(url, {waitUntil:'networkidle',timeout:60000});
    await p.locator('.ref').first().waitFor();
    await shot('start');
    assert.equal(await p.locator('.ref').count(), 4);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    await p.locator('.ref').first().click();
    await key('verses').locator('p').first().waitFor();
    assert.match(await key('verses').innerText(),/耶和华是我的牧者/);
    await shot('verse');
    await p.keyboard.press('Escape');
    await key('passage').waitFor({state:'hidden'});
    if (phone) await key('show-source').tap();
    await key('input').focus();
    const md = '# 渲染检查\n\n**约3:16-18** 和 诗篇第二十三篇\n\n> 彼前 5:7\n\n- 罗马书8章28节\n- 创24:30\n- 徒8:37\n\n`约1:1` [约 1:2](https://example.org)\n\n![远程图片](https://example.org/tracker.png)\n\n<script>alert(1)</script>\n\nA | B\n:---:|---\n约翰福音3:36–4:2 | 约 3:99';
    await key('input').evaluate((input,md) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain',md);
      input.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
    },md);
    assert.equal(await key('input').inputValue(),md);
    assert.equal(await p.locator('.ref').count(),7);
    assert.equal(await p.locator('article code .ref, article a .ref, article script, article img').count(),0);
    assert.equal(await p.locator('article table .ref').count(),1);
    await p.locator('.ref').first().click();
    await p.locator('#verses p').first().waitFor();
    assert.equal(await p.locator('#verses p').count(),3);
    assert.match(await key('verses').innerText(),/神爱世人/);
    await shot('range');
    await key('close').click();
    await p.locator('.ref').nth(4).click();
    assert.equal(await p.locator('#verses .num').innerText(),'29–30');
    await p.mouse.click(3,3);
    await key('passage').waitFor({state:'hidden'});
    await p.locator('.ref').nth(5).click();
    assert.match(await key('verses').innerText(),/有古卷加/);
    await key('close').click();
    await p.locator('.ref').last().click();
    assert.equal(await p.locator('#verses p').count(),3);
    assert.equal(await p.locator('#verses h3').count(),2);
    await key('close').click();
    await key('larger').click();
    assert.equal(await key('article').evaluate(el => getComputedStyle(el).fontSize),'20px');
    await key('theme').click();
    if (!phone) {
      await key('focus').click();
      assert.equal(await key('input-panel').isVisible(),false);
      await p.keyboard.press('Escape');
    } else await key('show-source').tap();
    await key('clear').click();
    assert.equal(await key('input').inputValue(),'');
    await key('sample').click();
    await shot('night');
    // Emulate both permission outcomes. Never read or change the system clipboard.
    await p.evaluate(() => Object.defineProperty(navigator,'clipboard',{
      configurable:true, value:{readText:async () => '## 粘贴按钮\n\n约 3:16'}
    }));
    await p.locator('.paste:visible').click();
    assert.equal(await p.locator('article h2').innerText(),'粘贴按钮');
    assert.equal(await p.locator('.ref').count(),1);
    await p.evaluate(() => { navigator.clipboard.readText = async () => { throw Error(); }; });
    await p.locator('.paste:visible').click();
    await key('notice').waitFor();
    assert.equal(await key('input').evaluate(el => document.activeElement === el),true);
    assert.match(await key('input').inputValue(),/粘贴按钮/);
    assert.equal(await p.evaluate(() => localStorage.length + sessionStorage.length),0);
    for (const [method,address] of requests) {
      assert.equal(method,'GET');
      assert(address.startsWith(url) && !address.includes('?'),address);
    }
    await key('input').fill('不会留存的内容');
    await p.reload({waitUntil:'networkidle'});
    assert(!((await key('input').inputValue()).includes('不会留存')));
    assert.deepEqual(errors,[]);
    console.log(width, 'OK: paste, preview, verses, ranges, notes, clear, reload, requests');
  } catch(err) {
    console.error({errors, requests});
    await shot('failure');
    throw err;
  } finally {
    await ctx.close();
  }
}

(async () => {
  const server = live ? null : await serve();
  const url = live || 'http://127.0.0.1:' + server.address().port + '/';
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.BROWSER_EXE, headless:true});
    await exercise(browser,url,1440,900,false);
    await exercise(browser,url,390,844,true);
    await exercise(browser,url,1024,768,false);
    await exercise(browser,url,360,740,true);
  } finally {
    if (browser) await browser.close();
    if (server) server.close();
  }
})().catch(e => { console.error(e);process.exitCode=1; });
