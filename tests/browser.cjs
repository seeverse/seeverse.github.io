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
    const name = req.url === '/' ? '/index.html' : req.url.split('?')[0];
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
    assert.equal(await p.locator('#hint, #output-panel .foot, #empty p').count(),0);
    assert.equal(await p.locator('#output-panel .bar #ref-count').textContent(),'4 处经文');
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
    assert.equal(await p.locator('#verses p').count(),1);
    assert.equal(await p.locator('#verses .num').count(),3);
    assert.equal(await key('passage').evaluate(el=> getComputedStyle(el).backgroundColor.startsWith('rgba(')),true);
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
    assert.equal(await p.locator('#verses p').count(),1);
    assert.deepEqual(await p.locator('#verses .num').allTextContents(),['3:36','4:1','4:2']);
    await p.evaluate(() => Object.defineProperty(navigator,'clipboard',{
      configurable:true, value:{writeText:async text => { window.copied = text; }}
    }));
    await key('copy').click();
    assert.match(await p.evaluate(()=>window.copied),/^.+\n\( 约翰福音 3:36 和合本 \)\n\n.+\n\( 约翰福音 4:1-2 和合本 \)$/);
    assert.equal(await key('copy-label').innerText(), '已复制');
    await key('close').click();
    await key('paper').evaluate(el => el.scrollTop = 0);
    await p.locator('#output-panel .bar').waitFor({state:'visible'});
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
    await key('theme').click();
    await key('reset').click();
    await checkInline(p,shot,width);
    await checkReading(p,phone,shot);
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
      assert(address.startsWith(url),address);
      if (address.includes('?')) assert(['reader.mjs?v=rich1','document.mjs?v=rich1'].includes(address.slice(url.length)),address);
    }
    await key('input').fill('不会留存的内容');
    await p.reload({waitUntil:'networkidle'});
    assert(!((await key('input').inputValue()).includes('不会留存')));
    assert.deepEqual(errors,[]);
    console.log(width, 'OK: inline, rich + Markdown copy, limits, clipboard rejection, toolbar, verses, paste, reload, requests');
  } catch(err) {
    console.error({errors, requests});
    await shot('failure');
    throw err;
  } finally {
    await ctx.close();
  }
}

async function checkInline(p,shot,width) {
  const key = id => p.locator('#'+id);
  const paste = text => p.evaluate(text => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain',text);
    document.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  },text);
  const original = await key('input').inputValue();
  // Use the browser's real ClipboardItem and Blobs, but intercept writes so
  // tests do not touch the user's system clipboard.
  await p.evaluate(()=>{
    navigator.clipboard.writeText = async text => { window.copied = text; window.rich = null; };
    navigator.clipboard.write = async items => {
      if (items.length !== 1) throw Error('expected one item');
      const [item] = items;
      window.rich = await (await item.getType('text/html')).text();
      window.copied = await (await item.getType('text/plain')).text();
    };
  });
  const copyBoth = async () => {
    await p.evaluate(()=>{window.rich = window.copied = null;});
    await key('copy-all').click();
    await p.waitForFunction(()=>window.copied !== null);
    const result = await p.evaluate(()=>({text:window.copied,html:window.rich}));
    assert(result.html && result.text);
    return result;
  };
  await key('inline-mode').click();
  await p.locator('.inline-verse').first().waitFor();
  assert.equal(await p.locator('.ref + .inline-verse').count(),4);
  assert.equal(await key('input').inputValue(),original);
  assert(await p.locator('.inline-verse').first().evaluate(el=>getComputedStyle(el).color!==getComputedStyle(el.parentNode).color));
  assert.equal(await p.locator('.inline-verse').first().evaluate(el=>getComputedStyle(el).fontWeight),'400');
  await shot('inline');
  const {text:sample,html} = await copyBoth();
  assert(sample.includes('**诗篇 23:2–3**〔`²'));
  assert(sample.includes('> —— 诗篇 23:1〔`¹'));
  assert(sample.startsWith('# 安歇的水边'));
  assert.equal(html.match(/background-color:/g).length,4);
  assert(!html.includes('<button'));
  await key('copy-all').click({modifiers:['Shift']});
  assert.equal(await p.evaluate(()=>window.copied),sample);
  assert.equal(await p.evaluate(()=>window.rich),null);
  await key('popup-mode').click();
  const popup = await copyBoth();
  assert.equal(popup.text,original);
  assert(popup.html.includes('<h1>安歇的水边</h1>'));
  assert(popup.html.includes('<strong>好牧人</strong>'));
  assert(!popup.html.includes('background-color:'));
  assert.equal(await p.locator('.inline-verse').count(),0);
  const text = '# 标题\n\n- **创世纪 1:1 到 30:1**，参看 约3:16。\n\n> `诗23:1` 和 [罗8:28](https://example.org)';
  await paste(text);
  await key('inline-mode').click();
  assert.equal(await p.locator('.inline-verse').count(),2);
  assert.match(await p.locator('.inline-verse').first().innerText(),/¹⁰[^〕]*……〕$/);
  const {text:output,html:richOutput} = await copyBoth();
  assert.match(output,/\*\*创世纪 1:1 到 30:1\*\*〔`¹.*……`〕，参看 约3:16〔`¹⁶/);
  assert(output.endsWith('> `诗23:1` 和 [罗8:28](https://example.org)'));
  await checkRichEditor(p,richOutput,width);
  await paste(output);
  assert.equal(await p.locator('article li code').count(),2);
  assert.equal(await p.locator('.inline-verse').count(),0);
  assert(await p.locator('article li code').first().evaluate(el=>el.getClientRects().length>1));
  assert(await key('paper').evaluate(el=>el.scrollWidth<=el.clientWidth));
  assert.deepEqual(await copyBoth(),{text:output,html:richOutput});
  await shot('code');
  await paste(text);
  await paste('字'.repeat(100001));
  await key('warning').waitFor();
  assert.match(await key('warn-message').innerText(),/10 万/);
  assert.equal(await key('notice').textContent(),'');
  assert.equal(await key('input').inputValue(),text);
  await key('dismiss').click();
  if (width===390 || width===1440) {
    await paste('字'.repeat(99999)+'🌳');
    assert.equal(Array.from((await copyBoth()).text).length,100000);
    const previous = await p.evaluate(()=>window.copied);
    const many = '创1:1-12\n\n'.repeat(1000);
    await paste(many);
    assert.equal(await p.locator('.inline-verse').count(),1000);
    await key('copy-all').click();
    await key('warning').waitFor();
    assert.match(await key('warn-message').innerText(),/20 万/);
    assert.equal(await p.evaluate(()=>window.copied),previous);
    await shot('limit');
    await key('dismiss').click();
    await paste(text);
  }
  await p.evaluate(()=>{navigator.clipboard.write=async()=>{throw Error('no html');};});
  await key('copy-all').click();
  assert.equal(await p.evaluate(()=>window.copied),output);
  assert.match(await key('notice').innerText(),/仅复制了 Markdown/);
  await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('unavailable');};});
  await key('copy-all').click();
  await key('warning').waitFor();
  assert.match(await key('warn-message').innerText(),/剪贴板/);
  await key('dismiss').click();
  await p.evaluate(()=>{navigator.clipboard.writeText=async text=>{window.copied=text;};});
  await key('popup-mode').click();
}

// A generic rich text input, not a logged-in Yuque session.
async function checkRichEditor(p,html,width) {
  const editor = await p.context().newPage();
  try {
    await editor.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div contenteditable="true" style="max-width:700px;min-height:160px;margin:24px auto;font:17px/1.8 sans-serif"></div>');
    await editor.bringToFront();
    await editor.locator('[contenteditable]').click();
    // Chrome can return false after inserting all blocks. Inspect the actual DOM.
    await editor.evaluate(value=>{
      const el = document.querySelector('[contenteditable]');
      el.focus();
      window.getSelection().collapse(el,0);
      document.execCommand('insertHTML',false,value);
    },html);
    assert.equal(await editor.locator('h1').innerText(),'标题');
    assert.equal(await editor.locator('li strong').innerText(),'创世纪 1:1 到 30:1');
    assert.doesNotMatch(await editor.locator('[contenteditable]').innerText(),/\*\*|# 标题|`/);
    assert.equal(await editor.locator('li code span').count(),2);
    const verse = editor.locator('li code span').first();
    assert.match(await verse.innerText(),/¹⁰.*……$/);
    assert.equal(await verse.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 242, 204)');
    assert.equal(await verse.evaluate(el=>getComputedStyle(el).fontWeight),'400');
    assert.equal(await editor.locator('blockquote code').innerText(),'诗23:1');
    assert.equal(await editor.locator('blockquote a').innerText(),'罗8:28');
    assert(await editor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (dir) await editor.screenshot({path:path.join(dir,(live?'live-':'local-')+width+'-rich.png')});
  } finally {
    await editor.close();
    await p.bringToFront();
  }
}

async function checkReading(p,phone,shot) {
  const paper = p.locator('#paper');
  const bar = p.locator('#output-panel .bar');
  const hidden = async () => {
    await bar.waitFor({state:'hidden'});
    assert.equal(await p.locator('.mast').isVisible(),false);
    if (phone) assert.equal(await p.locator('nav').isVisible(),false);
  };
  const visible = async () => {
    await bar.waitFor({state:'visible'});
    await p.waitForFunction(() => getComputedStyle(document.querySelector('.mast')).opacity==='1');
  };
  const paste = text => p.evaluate(text => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    document.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  }, text);
  await paste('# 长引用与跟读\n\n创世纪 1:1 到 30:1\n\n' +
    '## 牧者的引领\n\n阅读 **诗篇 23:2–3**，留意大卫用了哪些动词来描写牧者。祂使羊躺卧，领羊到水边，也使疲乏的心重新得力。\n\n'.repeat(30));
  await p.locator('.ref').first().click();
  await p.locator('#verses p').waitFor();
  assert.equal(await p.locator('#verses .num').count(),10);
  assert.equal(await p.locator('#verses .num').last().innerText(),'10');
  assert.match(await p.locator('#passage-status').innerText(),/前 10 节/);
  await shot('ten');
  await p.locator('#verses').evaluate(el=>el.scrollTop=el.scrollHeight);
  await p.locator('#copy').click();
  assert.match(await p.evaluate(()=>window.copied),/^起初.+\n\( 创世记 1:1-10 和合本 \)$/);
  assert.equal(await p.locator('#copy-label').innerText(),'已复制');
  assert.match(await p.locator('#passage-status').innerText(),/前 10 节/);
  await p.evaluate(() => {navigator.clipboard.writeText = async () => { throw Error('denied'); };});
  await p.locator('#copy').click();
  assert.match(await p.locator('#passage-status textarea').inputValue(),/\( 创世记 1:1-10 和合本 \)$/);
  await p.locator('#close').click();
  await visible();
  const initial = await paper.evaluate(el=>({height:el.clientHeight,max:el.scrollHeight-el.clientHeight}));
  if (phone) {
    const client = await p.context().newCDPSession(p);
    const touch = (type,y) => client.send('Input.dispatchTouchEvent',{
      type, touchPoints:y ? [{x:170,y}] : []
    });
    await touch('touchStart',590);
    for (let y = 550; y >= 190; y -= 40) {
      await touch('touchMove',y);
      await p.waitForTimeout(25);
    }
    await p.waitForTimeout(160);
    await touch('touchEnd');
    await client.detach();
  } else {
    await paper.hover();
    await p.mouse.wheel(0,420);
  }
  await hidden();
  await shot('hidden');
  const after = await paper.evaluate(el=>({height:el.clientHeight,max:el.scrollHeight-el.clientHeight}));
  assert(after.height > initial.height + 90);
  assert(Math.abs(after.max-initial.max)<=2);
  await paper.evaluate(el=>el.scrollTop=620);
  await paper.evaluate(el=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await paper.evaluate(el=>el.scrollTop=420);
  await visible();
  const y = await p.locator('article').evaluate(el=>el.getBoundingClientRect().top);
  await hidden();
  assert(Math.abs(await p.locator('article').evaluate(el=>el.getBoundingClientRect().top)-y)<2);
  await paper.evaluate(el=>el.scrollTop=0);
  await visible();
  if (phone) {
    await p.locator('#show-source').tap();
    await p.locator('#input').evaluate(el=>el.scrollTop=500);
    await p.locator('#show-read').tap();
    await visible();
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
