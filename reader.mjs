import { parseDocument, copyMarkdown, richClipboardHtml, characters, fitsInput, INPUT_LIMIT_LABEL, COPY_LIMIT_LABEL } from './document.mjs?v=ffb844d80ba3b170';
import { previewPassage, clipboardQuote } from './references.mjs?v=2bd15e514d15a152';
import lengths from './assets/lengths.mjs?v=f2bc0e50cf86c233';

const $ = id => document.getElementById(id);
import { createArticleDraft } from './draft.mjs?v=5e89f1caa0adb164';
import { webImport } from './web-import.mjs?v=0bc4c8b89c36815a';
import { articleAddress } from './article-body.mjs?v=7f06f8317b8e76ae';
// Standalone window context; not part of the portable reader imports.
import { retarget } from './references.mjs?v=2bd15e514d15a152';
import { candidates, picker } from './web-picker.mjs?v=72b9f43a80628893';
const staticSite = document.body.hasAttribute('data-static');
const sevenMarks = document.body.hasAttribute('data-sevenmarks');
const publicArticles = document.body.hasAttribute('data-public-articles');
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
const sample = `# 安歇的水边

${sevenMarks ? '粘贴 7Marks 文章网址，确认后直接阅读。也可以粘贴文章正文。' : staticSite ? '复制一篇文章，点「粘贴」直接阅读。想直接读取网址，可下载上方的 Android 版。' : '粘贴文章网址，确认后直接阅读。也可以粘贴文章正文。'}

点绿色出处，在浮窗里上下翻阅经文。点图钉可固定浮窗，拖动标题栏移位，拖右下角调整大小。选「行内」可把经文展开在文章里。

> 耶和华是我的牧者，我必不致缺乏。
> 主经文：诗篇 23:1

## 牧者的引领

读 **第 2–3 节**，留意大卫用了哪些动词来描写牧者。点开这处经文，再点浮窗里带下拉箭头的标题，可以改选书卷或章。

## 对照阅读

- **好牧人**：约翰福音 10:11–15
- **卸下忧虑**：彼前 5:7`;

const attached = new WeakMap();
const picks = new Map();
const settings = $('sv-settings-dialog'), preview = $('sv-chapter-preview');
const previewKey = 'seeverse:chapter-preview:1:standalone';
let chapterPreview = preview.value;
try {
  const saved = localStorage.getItem(previewKey);
  if ([...preview.options].some(item=>item.value===saved)) chapterPreview = saved;
} catch {} // Storage can be unavailable in a private browsing context.
let context;
function parseReader() {
  return parseDocument(source,inlineData,{splitChapters:true,contextChoice:undefined,picks,chapterPreview});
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
const available=()=>!document.hidden&&!settings.open&&!warning.open&&!openPassages.length&&!picker.isOpen()&&!switching;
// A portable export never falls back to an unconfigured local service.
const importer=staticSite?{open:false,cancel(){},show(){
  notice('网页版请粘贴文章正文；直接读取网址可使用 Android 版。');
}}:webImport({
  available,read:setDocument,invalidate:invalidatePaste,
  fits:fitsInput,limit:INPUT_LIMIT_LABEL,sevenMarks,publicArticles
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
  if(sevenMarks||publicArticles){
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
  if (dark) document.documentElement.dataset.readingTheme='dim';
  else document.documentElement.removeAttribute('data-reading-theme');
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
// Changing a preview can add hundreds of lines above the reader. Keep the
// first visible Markdown block in place, not the fraction of the document.
function updatePreviews() {
  const blocks = article.children, top = paper.getBoundingClientRect().top;
  let lo = 0, hi = blocks.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (blocks[mid].getBoundingClientRect().bottom <= top) lo = mid + 1;
    else hi = mid;
  }
  const before = blocks[lo]?.getBoundingClientRect();
  render(); // Do not replace the source or clear the article's location picks.
  const after = blocks[lo]?.getBoundingClientRect();
  if (before && after) paper.scrollTop += after.top - Math.max(before.top,top - after.height + 1);
  showTools(true);
}
const previewInfo = $('sv-preview-info'), previewHelp = $('sv-preview-help');
let previewPinned = false;
function explainPreview(open) {
  if (!open) previewPinned = false;
  previewInfo.setAttribute('aria-expanded', String(open));
  previewHelp.classList.toggle('expanded', open);
}
previewInfo.onpointerenter = e => { if (e.pointerType === 'mouse') explainPreview(true); };
previewInfo.onpointerleave = () => {
  if (!previewPinned && !previewInfo.matches(':focus-visible')) explainPreview(false);
};
previewInfo.onfocus = () => explainPreview(true);
previewInfo.onblur = () => explainPreview(false);
previewInfo.onclick = () => {
  previewPinned = !previewPinned;
  explainPreview(previewPinned);
};
// The lazily loaded scripture window also handles Escape in capture.
// Consume the first press for the explanation, not the enclosing dialog.
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
  if (!settings.open || !settings.contains(e.target) || !previewHelp.classList.contains('expanded')) return;
  e.preventDefault();
  explainPreview(false);
}, true);
settings.onclose = () => explainPreview(false);
$('sv-reader-settings').onclick = () => {
  if (switching) return;
  invalidatePaste();
  cancelOpening();
  showTools();
  preview.value = chapterPreview;
  settings.showModal();
};
$('sv-settings-cancel').onclick = () => settings.close();
$('sv-settings-save').onclick = () => {
  settings.close();
  if (preview.value === chapterPreview) return;
  chapterPreview = preview.value;
  try { localStorage.setItem(previewKey,chapterPreview); }
  catch { notice('浏览器不允许保存，本次阅读仍可使用此设置。'); }
  if (inlineData) updatePreviews();
};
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
  if (e.key === 'Escape' && !settings.open && !warning.open && !draft.open && !importer.open && !clearBox.open && !manual.open) {
    if (picker.isOpen() || loadingAnchor || openPassages.length || embedded) {
      e.preventDefault();
      if (!window.SeeVerseBack()) send('back');
    } else focusMode(false);
  }
});
window.SeeVerseBack = () => {
  if (settings.open) settings.close();
  else if (picker.isOpen()) picker.close();
  else if (importer.open || clearBox.open || manual.open) invalidatePaste();
  else if (draft.open) draft.cancel();
  else if (warning.open) warning.close();
  else if (window.V25OverlayBack?.back()) return true;
  else if (loadingAnchor) cancelOpening();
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
// The floating reader has its own shared USJ projection. Do not also
// download the inline edition until the user actually selects that mode.
let bible;
async function setMode(inline) {
  if (switching || inline === !!inlineData) return;
  if (inline) {
    switching = true;
    const loading = setTimeout(() => notice('正在加载和合本…'), 350);
    $('copy-all').disabled = true;
    $('inline-mode').setAttribute('aria-busy','true');
    const data = await (bible ??= loadBible());
    clearTimeout(loading);
    if ($('notice').textContent === '正在加载和合本…') $('notice').textContent = '';
    $('inline-mode').removeAttribute('aria-busy');
    switching = false;
    $('copy-all').disabled = !source.trim();
    if (!data) {
      bible = null;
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
    const previousPick=()=>{if(previous)picks.set(site.id,previous);else picks.delete(site.id);};
    picks.set(site.id,place);
    let parsed;
    if(inlineData){
      parsed=parseReader();
      if(parsed.error || parsed.records[index]?.ref.title!==next.title){
        previousPick();
        warn('未切换出处','此处无法行内展开，请切换到浮窗模式再试。');
        return;
      }
    }
    if(refresh&&!refresh(next)){
      previousPick();
      notice('没有找到完整经文，仍保留原出处');
      return;
    }
    if(parsed){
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
    if(!refresh)anchor.click();
  }}))focus();
}

// The exact same compare/ink/selection stack as the standalone Android
// app, loaded once from a fixed local asset. A click never sends an address.
const stage=$('slip-stage');
const liveReaders=new Set();
let desk, loading, loadingAnchor, loadingTimer;
function loadDesk(){
  if (loading) return loading;
  loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='./web-bundle/slip.js?v=16f97d5b26ee7845';
    script.onerror=()=>{script.remove();reject(new Error('slip'));};
    script.onload=()=>{
      try{
        const api=window.SeeVerseSlip.create(stage,notice);
        const address=window.SeeVerseAddress({codes,lengths,groupLinks:groupAnchors});
        resolve(desk={...api,...address});
      }catch(error){reject(error);}
    };
    document.head.append(script);
  }).catch(error=>{loading=null;throw error;});
  return loading;
}
function cancelOpening(){
  clearTimeout(loadingTimer);
  loadingAnchor?.removeAttribute('aria-busy');
  loadingAnchor=null;
  if($('notice').textContent==='正在加载经文…')notice('');
}
function closeLoose(reason='outside'){
  cancelOpening();
  for(const view of [...openPassages])view.reader.close(reason);
}
function closePassages(){
  cancelOpening();
  picker.close();
  // Includes detached pins; never leave a previous article's text or
  // retarget controls on a fresh document or in a BFCache snapshot.
  for(const reader of [...liveReaders])reader.close('replace');
}
function reportLayer(){
  if(embedded)send('layer',{open:!!liveReaders.size||warning.open});
}
function showReference(anchor,ref){
  const {compare,scripture,resolve,origin}=desk;
  const target=resolve(scripture,ref);
  const marked=ref.groupParts?resolve(scripture,ref,ref.groupParts):target;
  if(!target?.rows.length||!marked?.rows.length){notice('未找到完整经文，仍留在原文');return;}
  if(openPassages.length===2)openPassages[0].reader.close('replace');
  const view={anchor,group:ref.groupParts};
  const success=compare.openPreview(target.rows,{
    kind:'seeverse',portal:stage,focus:true,label:'引用经文',ariaLabel:'引用经文浮窗',
    origin:origin(anchor,view.group,!!inlineData),highlightRows:marked.rows,
    companion:openPassages.some(v=>v.reader===compare.preview),onLimit:notice,
    onRetarget:ref.site?(handle,replace)=>chooseSite(anchor,handle,pending,next=>{
      const updated=resolve(scripture,next);
      if(!updated?.rows.length||!replace(updated.rows))return false;
      if(updated.renumbered)notice('代上 22 章按纸本节号显示');
      return true;
    }):null,
    onReader(reader){
      view.reader=reader;
      liveReaders.add(reader);
      openPassages.push(view);
      anchor.setAttribute('aria-expanded','true');
      reportLayer();
    },
    onDispose(){liveReaders.delete(view.reader);reportLayer();},
    onClose(reason,restore){
      openPassages.splice(openPassages.indexOf(view),1);
      anchor.setAttribute('aria-expanded','false');
      if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});
      if(!openPassages.length&&!document.body.classList.contains('reading-down'))showTools(true);
    }
  });
  if(success&&target.renumbered)notice('代上 22:1 对应纸本 21:31，22:2–19 对应纸本 22:1–18');
}
article.addEventListener('click',async ({target:anchor})=>{
  const ref=attached.get(anchor);
  if(!ref||switching||picker.isOpen())return;
  if(ref.unresolved){
    closeLoose();
    chooseSite(anchor,anchor,pending);
    return;
  }
  const current=openPassages.find(view=>view.anchor===anchor);
  if(current)return current.reader.close('dismiss',true);
  if(loadingAnchor===anchor)return cancelOpening();
  if(!ref.groupParts||openPassages[0]?.group!==ref.groupParts)closeLoose('replace');
  clearTimeout(hideTimer);
  if(!desk){
    cancelOpening();
    loadingAnchor=anchor;
    anchor.setAttribute('aria-busy','true');
    loadingTimer=setTimeout(()=>notice('正在加载经文…'),300);
    try{await loadDesk();}
    catch{
      if(loadingAnchor===anchor){
        cancelOpening();
        notice('经文加载失败，原文已保留。请检查网络后再点一次出处。');
      }
      return;
    }
    if(loadingAnchor!==anchor)return;
    cancelOpening();
    if(!anchor.isConnected||attached.get(anchor)!==ref||document.hidden||!available()
       ||importer.open||draft.open||clearBox.open||manual.open)return;
  }
  showReference(anchor,ref);
});
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('.compare-slip,.paper-selection-tools,article .ref,dialog'))closeLoose();
},true);
if(embedded)new MutationObserver(reportLayer).observe(warning,{attributes:true,attributeFilter:['open']});

// Do not leave pending clipboard text in a hidden page or BFCache snapshot.
document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidatePaste();});
window.addEventListener('pagehide', () => {
  invalidatePaste();
  if (settings.open) settings.close();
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
