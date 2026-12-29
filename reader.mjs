import { parseDocument, copyMarkdown, richClipboardHtml, characters, fitsInput, INPUT_LIMIT_LABEL, COPY_LIMIT_LABEL } from './document.mjs?v=6ac35cf69e2bae0a';
import { previewPassage, clipboardQuote } from './references.mjs?v=f45eda075594738c';
import lengths from './assets/lengths.mjs?v=f2bc0e50cf86c233';

const $ = id => document.getElementById(id);
import { createArticleDraft } from './draft.mjs?v=5e89f1caa0adb164';
import { webImport } from './web-import.mjs?v=21dbc84188fc189a';
import { articleAddress } from './article-body.mjs?v=7f06f8317b8e76ae';
// Standalone window context; not part of the portable reader imports.
import { verseRows, retarget } from './references.mjs?v=f45eda075594738c';
import { candidates, picker } from './web-picker.mjs?v=3cfff1f60eaa949e';
const staticSite = document.body.hasAttribute('data-static');
const sevenMarks = document.body.hasAttribute('data-sevenmarks');
const pending = $('pending-site');
const paper = $('paper');
const article = $('article');
const openPassages = [];
const groupAnchors = new WeakMap();
const mobile = matchMedia('(max-width: 800px)');
const native = window.SeeVerseNative;
const embedded = window.frameElement?.id === 'seeverse-frame' && location.href === 'about:srcdoc';
// Codes used by the paper edition, in the canonical order of the SeeVerse data.
const codes = ('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH ' +
  'EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL ' +
  'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' ');
function send(type, payload = {}) {
  if (embedded) window.parent.postMessage({type:'seeverse:' + type,...payload}, new URL(document.baseURI).origin);
}
function renderLinks({book, parts}, bar) {
  if (!embedded || !codes[book]) return;
  const targets = new Map();
  for (const {a,b} of parts) {
    for (const p of a.ch === b.ch ? [a] : [a,b]) {
      const verse = p.v ?? 1;
      const key = p.ch + ':' + verse;
      if (targets.has(key)) continue;
      targets.set(key, {code:codes[book],chapter:p.ch,verse});
    }
  }
  const buttons = [];
  for (const [label, target] of targets) {
    const button = element('button', '读经 · ' + label, buttons.length ? 'outline' : 'primary');
    button.type = 'button';
    button.onclick = () => send('open', target);
    buttons.push(button);
  }
  bar.replaceChildren(...buttons);
  bar.hidden = !buttons.length;
}
const sample = `# 安歇的水边

${sevenMarks ? '粘贴 7Marks 文章网址，确认后直接阅读。也可以点「读网页」试读示例，或粘贴其他文章的正文。' : staticSite ? '复制一篇文章，点「粘贴」直接阅读。想直接读取网址，可下载上方的 Android 版。' : '点「读网页」，输入文章网址，确认后提取正文。也可以复制一段文字，点「粘贴」直接阅读。'}

试试下方的绿色出处：点开浮窗读前后文，或选「行内」把经文展开在文章里。

> 耶和华是我的牧者，我必不致缺乏。
> 主经文：诗篇 23:1

## 牧者的引领

读 **第 2–3 节**，留意大卫用了哪些动词来描写牧者。点开这处经文，再点浮窗里带下拉箭头的标题，可以改选书卷或章。

## 对照阅读

- **好牧人**：约翰福音 10:11–15
- **卸下忧虑**：彼前 5:7`;

const attached = new WeakMap();
const picks = new Map();
let context;
function parseReader() {
  return parseDocument(source,inlineData,{splitChapters:true,contextChoice:undefined,picks});
}
function attach(button,ref,index) {
  attached.set(button,ref);
  if (!ref.site) return;
  button.dataset.position=index;
  button.toggleAttribute('data-unresolved',!!ref.unresolved);
  button.toggleAttribute('data-chosen',picks.has(ref.site.id));
  button.setAttribute('aria-label',ref.unresolved ? '选择书卷和章：'+ref.site.raw : '查看经文：'+ref.title);
}
let records = [];
let inlineData = null;
let source = '';
let switching = false;
const warning = $('warning');
function warn(title,message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = '';
  $('warn-title').textContent = title;
  $('warn-message').textContent = message;
  if (!warning.open) warning.showModal();
}
$('dismiss').onclick = () => warning.close();

function render() {
  closePassages();
  const filled = !!source.trim();
  $('empty').hidden = filled;
  $('clear').hidden = !source;
  $('sample').hidden = !!source;
  $('copy-all').disabled = !filled || switching;
  const tpl = document.createElement('template');
  const parsed = parseReader();
  context=parsed.context;
  if (parsed.error) {
    inlineData = null;
    $('popup-mode').setAttribute('aria-pressed','true');
    $('inline-mode').setAttribute('aria-pressed','false');
    warn('已保留浮窗模式', parsed.error==='length' ?
      `插入经文后超过 ${COPY_LIMIT_LABEL}，请分段阅读和复制。` : '本机经文不完整，未插入。');
  }
  records = parsed.records;
  tpl.innerHTML = parsed.html;
  for (const link of tpl.content.querySelectorAll('a')) {
    if (native || embedded || !/^https?:\/\//i.test(link.getAttribute('href') || '')) {
      link.replaceWith(...link.childNodes);
    } else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow';
    }
  }
  tpl.content.querySelectorAll('button.ref').forEach((button,i) => {
    const {ref} = records[i];
    attach(button,ref,i);
    if (ref.groupParts) {
      if (!groupAnchors.has(ref.groupParts)) groupAnchors.set(ref.groupParts,[]);
      groupAnchors.get(ref.groupParts).push(button);
    }
  });
  const count = records.length;
  article.replaceChildren(tpl.content);
  $('ref-count').textContent = count ? count + ' 处经文' : '';
}

function acceptInput(value,silent=false) {
  if (fitsInput(value)) return true;
  if(!silent)warn('原文过长',`原文最多支持 ${INPUT_LIMIT_LABEL}（含空格和换行）。本次输入未添加，请分段粘贴。`);
  return false;
}

// Only movements in the article count. The passage and programmatic
// reflow after a font/layout change must not act like a reading gesture.
let lastTop = 0;
let hideTimer;
function readingTop() {
  return Math.max(0, Math.min(paper.scrollTop, paper.scrollHeight - paper.clientHeight));
}
function showTools(temporary = false) {
  clearTimeout(hideTimer);
  document.body.classList.remove('reading-down');
  lastTop = readingTop();
  if (temporary && lastTop > 2) {
    hideTimer = setTimeout(() => {
      if (!openPassages.length && readingTop() > 2 &&
          !document.activeElement.matches(':is(.mast,.bar) button:focus-visible')) hideTools();
    }, 2500);
  }
}
function hideTools() {
  clearTimeout(hideTimer);
  document.body.classList.add('reading-down');
}
paper.addEventListener('scroll', () => {
  if (openPassages.length) return;
  const top = readingTop();
  if (top <= 2) return showTools();
  const delta = top - lastTop;
  // Accumulate small trackpad movements but ignore momentum jitter.
  if (Math.abs(delta) < 10) return;
  lastTop = top;
  if (delta > 0) hideTools();
  else showTools(true);
}, {passive:true});
document.addEventListener('keydown', e => {
  if (e.key === 'Tab' && !openPassages.length) showTools();
});
document.addEventListener('pointerdown', e => {
  if (e.target.closest('.mast,#output-panel .bar')) showTools(true);
});
function setDocument(text, isSample = false, restoring = false) {
  text = text.replace(/\r\n?/g,'\n');
  if (!acceptInput(text)) return;
  invalidatePaste();
  document.body.toggleAttribute('data-sample', isSample);
  picks.clear();
  source = text;
  if(!restoring)draft.save(isSample ? null : text);
  render();
  paper.scrollTop = 0;
  showTools();
}

let noticeTimer;
function notice(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3600);
}

const slot='seeverse:last:1:standalone';
const clearBox=$('clear-dialog'),manual=$('manual-dialog');
const available=()=>!document.hidden&&!warning.open&&!openPassages.length&&!picker.isOpen()&&!switching;
// Public deployments either have a 7Marks ID service or no importer.
const importer=staticSite?{open:false,cancel(){},show(){
  notice('网页版请粘贴文章正文；直接读取网址可使用 Android 版。');
}}:webImport({
  available,read:setDocument,invalidate:invalidatePaste,
  fits:fitsInput,limit:INPUT_LIMIT_LABEL,sevenMarks
});
const draft = createArticleDraft({
  key:slot,container:document.body,readOnly:true,
  current:()=>document.body.hasAttribute('data-sample') ? null : source,
  available:()=>available()&&!importer.open&&!clearBox.open&&!manual.open,
  accept:acceptInput,notice,apply:text=>setDocument(text)
});
let revision=0;
function invalidatePaste() {
  revision++;
  draft.cancel();
  importer.cancel();
  if(clearBox.open)clearBox.close();
  if(manual.open)manual.close();
}
function offer(text,automatic=false) {
  if(!available()||importer.open||clearBox.open||draft.open)return;
  // A URL is only a suggestion. Even a deliberately pasted link never
  // starts network activity without pressing the URL dialog's Read button.
  const url=articleAddress(text);
  // Never pass the normalised URL to the public client: it would silently
  // promote HTTP or collapse invalid path segments before validation.
  if(sevenMarks){
    const raw=typeof text==='string'?text.trim():'';
    if(url||/^(?:[a-z][a-z\d+.-]*:\/\/|(?:www\.)?7marks\.life\/)\S+$/i.test(raw)){
      importer.show(raw);return;
    }
  }else if(url){importer.show(url);return;}
  draft.offer(text,automatic);
}
async function paste(automatic=false) {
  if(!available()||importer.open||clearBox.open||draft.open||manual.open)return;
  const ticket=++revision, until=performance.now()+4000;
  let timeout;
  try {
    const text = native ? native.paste() : await Promise.race([
      navigator.clipboard.readText(),
      new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),4000);})
    ]);
    if(ticket!==revision || document.hidden)return;
    if(typeof text!=='string' || performance.now()>=until)throw Error('Clipboard unavailable');
    offer(text,automatic);
  } catch {
    // The platform may require a gesture. An automatic probe never moves
    // focus, selects a draft, or triggers a second clipboard request.
    if(automatic || ticket!==revision || document.hidden)return;
    if(available()&&!draft.open&&!importer.open&&!clearBox.open)manual.showModal();
  } finally {
    clearTimeout(timeout);
  }
}
document.querySelectorAll('.paste').forEach(button=>button.addEventListener('click',e=>{
  if(e.isTrusted)paste();
}));
document.addEventListener('paste',event=>{
  if(importer.open||clearBox.open||warning.open||draft.open||openPassages.length||picker.isOpen())return;
  event.preventDefault();
  invalidatePaste();
  offer(event.clipboardData?.getData('text/plain'));
});
const field=$('manual-paste');
field.addEventListener('beforeinput',e=>e.preventDefault());
field.addEventListener('input',()=>{field.value='';});
$('cancel-paste').onclick=()=>manual.close();
$('clear').onclick=()=>{
  invalidatePaste();
  clearBox.showModal();
};
$('confirm-clear').onclick=()=>setDocument('');
$('cancel-clear').onclick=()=>clearBox.close();
$('sample').onclick = $('load-example').onclick = () => setDocument(sample, true);
window.addEventListener('storage',e=>{
  if(e.key===slot||e.key===null)invalidatePaste();
});

function setIcon(button, id) {
  button.querySelector('use').setAttribute('href', '#' + id);
}
$('theme').onclick = () => {
  const dark = document.documentElement.classList.toggle('dark');
  const title = dark ? '日间模式' : '夜间模式';
  $('theme').title = title;
  $('theme').setAttribute('aria-label', title);
  setIcon($('theme'), dark ? 'sun' : 'moon');
};
function withPosition(change) {
  const max = paper.scrollHeight - paper.clientHeight;
  const fraction = max > 0 ? paper.scrollTop / max : 0;
  change();
  paper.scrollTop = fraction * (paper.scrollHeight - paper.clientHeight);
  showTools(true);
}
function focusMode(on) {
  withPosition(() => {
    document.body.classList.toggle('focus', on);
    $('focus').setAttribute('aria-pressed', String(on));
    $('focus').querySelector('span').textContent = on ? '退出专注' : '专注阅读';
    setIcon($('focus'), on ? 'collapse' : 'expand');
  });
}
$('focus').onclick = () => focusMode(!document.body.classList.contains('focus'));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !warning.open && !draft.open && !importer.open && !clearBox.open && !manual.open) {
    if (picker.isOpen() || openPassages.length || embedded) {
      e.preventDefault();
      if (!window.SeeVerseBack()) send('back');
    } else focusMode(false);
  }
});
window.SeeVerseBack = () => {
  if (picker.isOpen()) picker.close();
  else if (importer.open || clearBox.open || manual.open) invalidatePaste();
  else if (draft.open) draft.cancel();
  else if (warning.open) warning.close();
  else if (openPassages.length) openPassages.at(-1).close(true);
  else if (document.body.classList.contains('focus')) focusMode(false);
  else return false;
  return true;
};
mobile.addEventListener('change', () => {
  focusMode(false);
});
let size = 18;
function resize(next) {
  size = Math.min(30, Math.max(14, next));
  withPosition(() => document.documentElement.style.setProperty('--size', size + 'px'));
  $('reset').textContent = size;
  $('larger').disabled = size === 30;
  $('smaller').disabled = size === 14;
}
$('smaller').onclick = () => resize(size - 2);
$('larger').onclick = () => resize(size + 2);
$('reset').onclick = () => resize(18);

// A single, fixed request for the entire edition. No query, book, chapter or
// user text is sent to the host when a scripture address is clicked.
async function loadBible() {
  try {
    const response = await fetch('./assets/cuv.json?v=18c5d168f64feb3c', {credentials:'omit'});
    if (!response.ok) return null;
    const data = await response.json();
    if (data.length !== 66 || !lengths.every((book,i) => data[i].length === book.length &&
        book.every((max,j) => data[i][j].length === max))) return null;
    return data;
  } catch {
    return null;
  }
}
let bible = loadBible();
// The popup renderer and inline mode share the same edition; only the popup is a preview.
async function setMode(inline) {
  if (switching || inline === !!inlineData) return;
  if (inline) {
    switching = true;
    const loading = setTimeout(() => notice('正在加载和合本…'), 350);
    $('copy-all').disabled = true;
    $('inline-mode').setAttribute('aria-busy','true');
    const data = await bible;
    clearTimeout(loading);
    if ($('notice').textContent === '正在加载和合本…') $('notice').textContent = '';
    $('inline-mode').removeAttribute('aria-busy');
    switching = false;
    $('copy-all').disabled = !source.trim();
    if (!data) {
      bible = loadBible();
      warn('经文尚未加载','仍保留浮窗模式，请检查网络后重新选择「行内」。');
      return;
    }
    inlineData = data;
  } else inlineData = null;
  $('popup-mode').setAttribute('aria-pressed',String(!inline));
  $('inline-mode').setAttribute('aria-pressed',String(inline));
  withPosition(render);
}
$('popup-mode').onclick = () => setMode(false);
$('inline-mode').onclick = () => setMode(true);
async function copyPlain(text) {
  if (native) {
    if (!native.copy(text,'')) throw new Error('Clipboard write failed');
    return;
  }
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return; } catch { /* WebView fallback */ }
  }
  if (!embedded) throw new Error('Clipboard unavailable');
  // Only on explicit copy, within the focused document. Do not send text to the reader.
  let written = false;
  const handler = e => {
    if (!e.clipboardData) return;
    e.clipboardData.setData('text/plain',text);
    e.preventDefault();
    written = true;
  };
  document.addEventListener('copy',handler,{once:true});
  try {
    if (!document.execCommand('copy') || !written) throw new Error('Clipboard unavailable');
  } finally { document.removeEventListener('copy',handler); }
}
async function copyFullText(markdown, includeRich) {
  if (native) {
    if (includeRich && native.copy(markdown, richClipboardHtml(markdown))) return '已复制富文本和 Markdown';
    await copyPlain(markdown);
    return includeRich ? '仅复制了 Markdown，未能复制富文本' : '已复制 Markdown 全文';
  }
  if (includeRich && navigator.clipboard?.write && window.ClipboardItem) {
    try {
      // One clipboard item: rich editors can use HTML; plain editors get Markdown.
      const item = new ClipboardItem({
        'text/html': new Blob([richClipboardHtml(markdown)], {type:'text/html'}),
        'text/plain': new Blob([markdown], {type:'text/plain'}),
      });
      await navigator.clipboard.write([item]);
      return '已复制富文本和 Markdown';
    } catch {
      // Some browsers support only plain text, or reject large HTML payloads.
    }
  }
  await copyPlain(markdown);
  return includeRich ? '仅复制了 Markdown，浏览器未能复制富文本' : '已复制 Markdown 全文';
}
$('copy-all').onclick = async event => {
  if (switching || !source.trim()) return;
  $('notice').textContent = '';
  const result = copyMarkdown(source,records);
  if (result.error === 'length') {
    warn('不支持复制全文',`插入经文后的 Markdown 超过 ${COPY_LIMIT_LABEL}，无法一次复制。请分段处理，或切换到「浮窗」复制原文。`);
    return;
  }
  if (result.error) {
    warn('无法复制全文','部分经文在原文中的位置无法确认。请简化该处的 Markdown 格式，或切换到「浮窗」复制原文。');
    return;
  }
  try {
    const message = await copyFullText(result.text, !event.shiftKey);
    if (!warning.open) notice(message);
  } catch {
    warn('不支持复制全文','浏览器未能写入剪贴板。请检查剪贴板权限，或缩短原文后重试。');
  }
};
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const rowId = row => row.ch + ':' + row.from;
function verseNode(row, multi, cited) {
  const span = element('span','');
  span.dataset.verse = rowId(row);
  span.toggleAttribute('data-cited',cited);
  span.append(element('span',multi ? row.ch + ':' + row.number : row.number,'num'),'\u2060');
  if (row.note) span.append(element('small','〔和合本脚注 · 有古卷加〕'));
  span.append(element('span',row.text,'verse-body'));
  return span;
}
function alignVerse(verses,row) {
  const line = row.querySelector('.verse-body').getBoundingClientRect();
  const padding = parseFloat(getComputedStyle(verses).fontSize)*.5;
  verses.scrollTop += line.top - verses.getBoundingClientRect().top - padding;
}

// Grouped citations and inferred verse addresses benefit from surrounding
// context. Keep explicit single references compact. Context never enters copy.
function populate(verses,data,ref,rows) {
  const inferred=ref.site&&rows.length&&ref.parts.every(({a,b})=>
    a.ch===rows[0].ch&&b.ch===a.ch&&a.v!=null&&b.v!=null);
  if (!ref.groupParts&&!inferred) {
    const p = element('p','');
    const multi = rows.some(r => r.ch !== rows[0].ch);
    for (const row of rows) p.append(verseNode(row,multi,true));
    verses.replaceChildren(p);
    verses.scrollTop = 0;
    return;
  }
  const cited = new Set(), chapters = new Set();
  const marked=ref.groupParts ? verseRows(data,{book:ref.book,parts:ref.groupParts}) : rows;
  for (const row of marked) {
    cited.add(rowId(row));
    chapters.add(row.ch);
  }
  const fragment = document.createDocumentFragment();
  for (const ch of [...chapters].sort((a,b)=>a-b)) {
    const p = element('p','');
    fragment.append(element('h3','第 '+ch+(ref.book===18?' 篇':' 章')),p);
    for (const row of verseRows(data,{book:ref.book,parts:[{a:{ch},b:{ch}}]}))
      p.append(verseNode(row,false,cited.has(rowId(row))));
  }
  verses.replaceChildren(fragment);
  const first = rows[0] && verses.querySelector('[data-verse="'+rowId(rows[0])+'"]');
  if (first) alignVerse(verses,first);
}

// Keep the other button tappable after opening the first window. Wide
// screens compare side by side; narrow screens stack or straddle the link.
function arrangePassages() {
  const active = openPassages.at(-1);
  if (!active?.ref.groupParts) return;
  const gap = 8, w = innerWidth, h = innerHeight;
  const anchor = active.anchor.getBoundingClientRect();
  let top = anchor.top, bottom = anchor.bottom;
  for (const other of groupAnchors.get(active.ref.groupParts)) {
    const box = other.getBoundingClientRect();
    if (Math.abs(box.top-anchor.top) < 100) {
      top = Math.min(top,box.top);
      bottom = Math.max(bottom,box.bottom);
    }
  }
  const wide = w >= 840 || (h < 480 && w >= 640);
  const count = openPassages.length;
  const cols = wide ? count : 1;
  const width = Math.min(520,wide ? Math.floor((w-3*gap)/2) : w-2*gap);
  const left = Math.max(gap,Math.min(w-gap*cols-width*cols,
    (anchor.left+anchor.right-width*cols-gap*(cols-1))/2));
  const up = Math.min(h-gap,Math.max(gap,top-gap));
  const down = Math.max(gap,Math.min(h-gap,bottom+gap));
  const split = !wide && count===2 && Math.min(up-gap,h-down-gap) >= 164;
  const stack = split || wide ? 1 : count;
  openPassages.forEach(({panel},i) => {
    // Preserve the current reading anchor on a fold/rotation. This can be
    // the other chapter, not the one that originally opened this window.
    const verses = panel.querySelector('.verses');
    let mark;
    if (panel.open && panel.offsetWidth!==width) {
      const y = verses.getBoundingClientRect().top + 2;
      const rows = [...verses.querySelectorAll('[data-verse]')];
      mark = rows.find(row=>row.hasAttribute('data-cited') &&
        Math.abs(row.querySelector('.verse-body').getBoundingClientRect().top-y)<16)
        || rows.find(row=>row.getBoundingClientRect().bottom>y);
    }
    const above = split ? i===0 : up > h-down;
    const room = above ? up-gap : h-down-gap;
    const height = Math.min(410,Math.max(90,Math.floor((room-gap*(stack-1))/stack)));
    const y = (above ? up-height*stack-gap*(stack-1) : down) + (stack===1?0:i*(height+gap));
    Object.assign(panel.style,{top:y+'px',left:(left+(wide?i*(width+gap):0))+'px',
      width:width+'px',height:height+'px'});
    if (mark) alignVerse(verses,mark);
  });
}
window.addEventListener('resize',arrangePassages);

// One decision affects one source occurrence only. Regenerate inline copy
// coordinates, but keep the live article, its anchor and the open panel.
function chooseSite(anchor,handle,owner,refresh) {
  const old=attached.get(anchor), site=old?.site;
  if(!site||switching||draft.open||picker.isOpen()||!anchor.isConnected)return;
  const index=Number(anchor.dataset.position);
  const choices=candidates(old,index,records,context);
  invalidatePaste();
  if(owner===pending)owner.show();
  function focus(){
    if(owner===pending)owner.close();
    if(handle.isConnected)handle.focus({preventScroll:true});
  }
  if(!picker.open({...choices,owner,anchor:handle,cancel:focus,choose(place){
    focus();
    if(attached.get(anchor)!==old||!anchor.isConnected)return;
    if(place.book===choices.current?.book&&place.ch===choices.current.ch)return;
    const result=retarget(site,place);
    if(!result)return;
    const next={...result,start:old.start,end:old.end};
    const previous=picks.get(site.id);
    picks.set(site.id,place);
    if(inlineData){
      const parsed=parseReader();
      if(parsed.error || parsed.records[index]?.ref.title!==next.title){
        if(previous)picks.set(site.id,previous);else picks.delete(site.id);
        warn('未切换出处','此处无法行内展开，请切换到浮窗模式再试。');
        return;
      }
      const tpl=document.createElement('template');
      tpl.innerHTML=parsed.html;
      const extra=tpl.content.querySelectorAll('button.ref')[index]?.nextElementSibling;
      const top=anchor.getBoundingClientRect().top;
      if(anchor.nextElementSibling?.classList.contains('inline-verse'))anchor.nextElementSibling.remove();
      if(extra?.classList.contains('inline-verse'))anchor.after(extra);
      records=parsed.records;
      paper.scrollTop+=anchor.getBoundingClientRect().top-top;
    }else records[index].ref=next;
    attach(anchor,next,index);
    if(refresh)refresh(next);else anchor.click();
  }}))focus();
}

function makePassage(panel,second) {
  const controls = {};
  for (const el of [panel,...panel.querySelectorAll('[id]')]) {
    controls[el.id] = el;
    if (second) el.id += '-second';
  }
  const {reference,copy,verses,retry} = controls;
  const status = controls['passage-status'],label = controls['copy-label'];
  panel.setAttribute('aria-labelledby',reference.id);
  const view = {panel,open,close};
  let quote = '', limitHint = '', feedbackTimer, version = 0;
  function clearFeedback() {
    clearTimeout(feedbackTimer);
    copy.classList.remove('copied');
    label.textContent = '复制';
  }
  function close(restore=false) {
    if (!view.ref) return;
    version++;
    openPassages.splice(openPassages.indexOf(view),1);
    const {anchor} = view;
    anchor.setAttribute('aria-expanded','false');
    view.ref = view.anchor = null;
    if (panel.open) panel.close();
    clearFeedback();
    status.replaceChildren();
    verses.replaceChildren();
    reference.textContent = quote = limitHint = '';
    copy.disabled = true;
    panel.removeAttribute('style');
    arrangePassages();
    if (restore) (openPassages.at(-1)?.panel.querySelector('.passage-close') || anchor).focus({preventScroll:true});
    if (!openPassages.length && !document.body.classList.contains('reading-down')) showTools(true);
  }
  copy.onclick = async () => {
    if (!quote) return;
    const ticket = version;
    clearFeedback();
    try {
      await copyPlain(quote);
      if (ticket !== version) return;
      status.textContent = limitHint;
      copy.classList.add('copied');
      label.textContent = '已复制';
      feedbackTimer = setTimeout(clearFeedback,1600);
    } catch {
      if (ticket !== version) return;
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = quote;
      field.setAttribute('aria-label','手动复制经文和出处');
      status.replaceChildren('浏览器未允许复制，请手动复制下方文字。',field);
      field.focus();
      field.select();
    }
  };
  async function load() {
    const ticket = ++version;
    verses.textContent = '正在加载和合本…';
    retry.hidden = true;
    const data = await bible;
    if (ticket !== version) return;
    if (!data) {
      verses.textContent = '经文暂未加载成功，请检查网络后重试。';
      retry.hidden = false;
      return;
    }
    const {ref} = view;
    const {rows,count,truncated} = previewPassage(data,ref);
    populate(verses,data,ref,rows);
    quote = clipboardQuote(ref.book,rows);
    copy.disabled = !quote;
    if (truncated) {
      limitHint = (ref.groupParts?'仅复制前 ':'仅展示并复制前 ') + count + ' 节' + (count < 10 ? '（下一组合节未拆分）' : '');
      status.textContent = limitHint;
    }
  }
  function refresh(ref) {
    clearFeedback();
    status.replaceChildren();
    copy.disabled=true;
    quote=limitHint='';
    view.ref=ref;
    renderLinks(ref,controls['read-in-book']);
    panel.toggleAttribute('data-adjustable',!!ref.site);
    if(ref.site){
      let change=reference.querySelector('button');
      if(!change){
        change=element('button','','switch-location');
        change.type='button';
        change.setAttribute('aria-haspopup','dialog');
        change.onclick=()=>chooseSite(view.anchor,change,panel,refresh);
        reference.replaceChildren(change);
      }
      change.textContent=ref.title;
      change.setAttribute('aria-label',ref.title+'，切换经文出处');
    }else reference.textContent=ref.title;
    load();
  }
  function open(ref,anchor) {
    view.ref = ref;
    view.anchor = anchor;
    openPassages.push(view);
    anchor.setAttribute('aria-expanded','true');
    refresh(ref);
    panel.toggleAttribute('data-group',!!ref.groupParts);
    if (ref.groupParts) {
      arrangePassages();
      panel.show();
    } else panel.showModal();
  }
  controls.close.onclick = () => close(true);
  retry.onclick = () => { bible = loadBible(); load(); };
  panel.addEventListener('close',()=>{ if (!panel.open) close(); });
  panel.addEventListener('click', e => {
    if (e.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      close(true);
  });
  return view;
}

const primary = $('passage'), twin = primary.cloneNode(true);
const windows = [makePassage(primary,false),makePassage(twin,true)];
primary.after(twin);
function closePassages() {
  picker.close();
  while (openPassages.length) openPassages.at(-1).close();
}
article.addEventListener('click', e => {
  const ref = attached.get(e.target);
  if (!ref) return;
  if(ref.unresolved){
    closePassages();
    chooseSite(e.target,e.target,pending);
    return;
  }
  const current = openPassages.find(view => view.ref===ref);
  if (current) return current.close(true);
  if (openPassages[0]?.ref.groupParts !== ref.groupParts) closePassages();
  if (openPassages.length===windows.length) openPassages[0].close();
  clearTimeout(hideTimer);
  windows.find(view=>!view.ref).open(ref,e.target);
});
document.addEventListener('click',e=>{
  if(e.composedPath().some(el=>el.id==='sv-context-picker'))return;
  if (openPassages.length && !e.target.closest('.passage,article .ref,#warning')) closePassages();
});
if (embedded) {
  const layers = new MutationObserver(()=>send('layer',{open:!!openPassages.length || warning.open}));
  for (const modal of [primary,twin,warning]) layers.observe(modal,{attributes:true,attributeFilter:['open']});
}

// Do not leave pending clipboard text in a hidden page or BFCache snapshot.
document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidatePaste();});
window.addEventListener('pagehide', () => {
  invalidatePaste();
  closePassages();
  if (warning.open) warning.close();
  source = '';
  records = [];
  picks.clear();
  context=null;
  article.replaceChildren();
});
function checkClipboard(){
  if(self!==top)return;
  if(document.hidden || (native && !document.hasFocus())){
    const ticket=revision;
    const resume=()=>{
      if(document.hidden || (native && !document.hasFocus()))return;
      document.removeEventListener('visibilitychange',resume);
      window.removeEventListener('focus',resume);
      if(ticket===revision)paste(true);
    };
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('focus',resume);
  }else paste(true);
}
function openArticle(){
  const text=draft.restore();
  setDocument(text??sample,text===null,true);
  checkClipboard();
}
if(native)window.SeeVerseReopen=checkClipboard;
window.addEventListener('pageshow', e => { if (e.persisted)openArticle(); });
openArticle();
send('ready');
