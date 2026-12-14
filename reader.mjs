import { parseDocument, copyMarkdown, richClipboardHtml, characters, INPUT_LIMIT } from './document.mjs?v=rich1';
import { previewPassage, clipboardQuote } from './references.mjs';
import lengths from './assets/lengths.mjs';

const $ = id => document.getElementById(id);
const input = $('input');
const paper = $('paper');
const article = $('article');
const dialog = $('passage');
const mobile = matchMedia('(max-width: 800px)');
const sample = `# 安歇的水边

> 耶和华是我的牧者，我必不致缺乏。
> —— 诗篇 23:1

## 牧者的引领

读 **诗篇 23:2–3**，留意大卫用了哪些动词来描写牧者。祂使羊躺卧，领羊到水边，也使疲乏的心重新得力。

## 对照阅读

- **好牧人**：约翰福音 10:11–15
- **卸下忧虑**：彼前 5:7`;

const attached = new WeakMap();
let records = [];
let inlineData = null;
let lastInput = '';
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

let timer;
function render() {
  clearTimeout(timer);
  timer = null;
  const source = input.value;
  const filled = !!source.trim();
  $('empty').hidden = filled;
  $('clear').hidden = !source;
  $('sample').hidden = !!source;
  $('count').textContent = characters(source).toLocaleString('zh-CN') + ' 字符';
  $('copy-all').disabled = !filled || switching;
  const tpl = document.createElement('template');
  const parsed = parseDocument(source,inlineData);
  records = parsed.records;
  tpl.innerHTML = parsed.html;
  for (const link of tpl.content.querySelectorAll('a')) {
    if (!/^https?:\/\//i.test(link.getAttribute('href') || '')) {
      link.replaceWith(...link.childNodes);
    } else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow';
    }
  }
  tpl.content.querySelectorAll('button.ref').forEach((button,i) => attached.set(button,records[i].ref));
  const count = records.length;
  article.replaceChildren(tpl.content);
  $('ref-count').textContent = count ? count + ' 处经文' : '';
}

function acceptInput(value) {
  if (value.length <= INPUT_LIMIT || characters(value,INPUT_LIMIT) <= INPUT_LIMIT) return true;
  warn('原文过长','原文最多支持 10 万字符（含空格和换行）。本次输入未添加，请分段粘贴。');
  return false;
}

// Only movements in the article count. The source, passage and programmatic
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
      if (!dialog.open && readingTop() > 2 &&
          !document.activeElement.matches(':is(.mast,nav,.bar) button:focus-visible')) hideTools();
    }, 2500);
  }
}
function hideTools() {
  clearTimeout(hideTimer);
  document.body.classList.add('reading-down');
}
paper.addEventListener('scroll', () => {
  if (dialog.open || (mobile.matches && document.body.dataset.pane !== 'read')) return;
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
  if (e.key === 'Tab' && !dialog.open) showTools();
});
document.addEventListener('pointerdown', e => {
  if (e.target.closest('#input-panel')) showTools();
  else if (e.target.closest('.mast,nav,#output-panel .bar')) showTools(true);
});
function switchPane(which) {
  document.body.dataset.pane = which;
  for (const item of ['read','source'])
    $('show-' + item).setAttribute('aria-pressed', String(which === item));
  if (which === 'read') {
    input.blur();
    if (timer) render();
  } else input.focus();
  showTools(which === 'read');
}
function setDocument(text, isSample = false) {
  text = text.replace(/\r\n?/g,'\n');
  if (!acceptInput(text)) return;
  document.body.toggleAttribute('data-sample', isSample);
  lastInput = input.value = text;
  input.setSelectionRange(0, 0);
  input.scrollTop = 0;
  render();
  paper.scrollTop = 0;
  showTools();
  if (mobile.matches) switchPane(text ? 'read' : 'source');
}

let noticeTimer;
function notice(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3600);
}

async function paste() {
  let text;
  try {
    text = await navigator.clipboard.readText();
  } catch {
    if (mobile.matches) switchPane('source');
    input.focus();
    input.select();
    notice(mobile.matches ? '请在原文框内长按，选择「粘贴」' : '请在原文框内按 Ctrl / ⌘ + V 粘贴');
    return;
  }
  if (text.trim()) setDocument(text);
  else notice('剪贴板中没有文字');
}
document.querySelectorAll('.paste').forEach(button => button.addEventListener('click', paste));
document.addEventListener('paste', event => {
  if (dialog.open || warning.open) return;
  const text = event.clipboardData?.getData('text/plain');
  if (!text) return;
  if (event.target === input && !document.body.hasAttribute('data-sample')) {
    const next = input.value.slice(0,input.selectionStart) + text.replace(/\r\n?/g,'\n') +
      input.value.slice(input.selectionEnd);
    if (!acceptInput(next)) { event.preventDefault(); return; }
    // Keep native selection replacement and undo for corrections in the source field.
    if (mobile.matches) requestAnimationFrame(() => switchPane('read'));
    return;
  }
  event.preventDefault();
  setDocument(text);
});
input.addEventListener('input', () => {
  if (!acceptInput(input.value)) {
    input.value = lastInput;
    return;
  }
  lastInput = input.value;
  $('copy-all').disabled = !lastInput.trim() || switching;
  showTools();
  document.body.removeAttribute('data-sample');
  clearTimeout(timer);
  timer = setTimeout(render, 90);
});
$('clear').onclick = () => { setDocument(''); input.focus(); };
$('sample').onclick = $('load-example').onclick = () => setDocument(sample, true);
$('show-source').onclick = () => switchPane('source');
$('show-read').onclick = () => switchPane('read');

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
  if (e.key === 'Escape' && !dialog.open && !warning.open) focusMode(false);
});
mobile.addEventListener('change', () => {
  focusMode(false);
  if (mobile.matches) switchPane('read');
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
    const response = await fetch('./assets/cuv.json', {credentials:'omit'});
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
// The popup renderer and inline mode share the same edition and passage limit.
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
    $('copy-all').disabled = !input.value.trim();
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
async function copyFullText(markdown, includeRich) {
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
  await navigator.clipboard.writeText(markdown);
  return includeRich ? '仅复制了 Markdown，浏览器未能复制富文本' : '已复制 Markdown 全文';
}
$('copy-all').onclick = async event => {
  if (switching || !input.value.trim()) return;
  $('notice').textContent = '';
  if (timer) render();
  const result = copyMarkdown(input.value,records);
  if (result.error === 'length') {
    warn('不支持复制全文','插入经文后的 Markdown 超过 20 万字符，无法一次复制。请分段处理，或切换到「浮窗」复制原文。');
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
let activeRef;
let quote = '', limitHint = '', feedbackTimer;
function clearFeedback() {
  clearTimeout(feedbackTimer);
  $('copy').classList.remove('copied');
  $('copy-label').textContent = '复制';
}
function resetCopy() {
  clearFeedback();
  quote = limitHint = '';
  $('copy').disabled = true;
  $('passage-status').replaceChildren();
}
$('copy').onclick = async () => {
  const current = activeRef;
  if (!current || !quote) return;
  clearFeedback();
  try {
    await navigator.clipboard.writeText(quote);
    if (current !== activeRef || !dialog.open) return;
    $('passage-status').textContent = limitHint;
    $('copy').classList.add('copied');
    $('copy-label').textContent = '已复制';
    feedbackTimer = setTimeout(clearFeedback, 1600);
  } catch {
    if (current !== activeRef || !dialog.open) return;
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.value = quote;
    field.setAttribute('aria-label', '手动复制经文和出处');
    $('passage-status').replaceChildren('浏览器未允许复制，请手动复制下方文字。', field);
    field.focus();
    field.select();
  }
};
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
async function openPassage(ref) {
  clearTimeout(hideTimer);
  resetCopy();
  activeRef = ref;
  $('reference').textContent = ref.title;
  $('verses').textContent = '正在加载和合本…';
  $('retry').hidden = true;
  if (!dialog.open) dialog.showModal();
  const data = await bible;
  if (!dialog.open || activeRef !== ref) return;
  if (!data) {
    $('verses').textContent = '经文暂未加载成功，请检查网络后重试。';
    $('retry').hidden = false;
    return;
  }
  const {rows, count, truncated} = previewPassage(data, ref);
  const content = document.createElement('p');
  const multi = rows.some(r => r.ch !== rows[0].ch);
  for (const row of rows) {
    const label = multi ? row.ch + ':' + row.number : row.number;
    content.append(element('span', label, 'num'), '\u2060');
    if (row.note) content.append(element('small', '〔和合本脚注 · 有古卷加〕'));
    content.append(row.text);
  }
  $('verses').replaceChildren(content);
  $('verses').scrollTop = 0;
  quote = clipboardQuote(ref.book, rows);
  $('copy').disabled = !quote;
  if (truncated) {
    limitHint = '仅展示并复制前 ' + count + ' 节' + (count < 10 ? '（下一组合节未拆分）' : '');
    $('passage-status').textContent = limitHint;
  }
}
article.addEventListener('click', e => {
  const ref = attached.get(e.target);
  if (ref) openPassage(ref);
});
$('retry').onclick = () => { bible = loadBible(); openPassage(activeRef); };
$('close').onclick = () => dialog.close();
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  if (!document.body.classList.contains('reading-down')) showTools(true);
  activeRef = undefined;
  resetCopy();
  $('verses').replaceChildren();
  $('reference').textContent = '';
});

// No drafts, storage or URL parameters. Discard before a possible history snapshot.
window.addEventListener('pagehide', () => {
  if (dialog.open) dialog.close();
  if (warning.open) warning.close();
  clearTimeout(timer);
  lastInput = input.value = '';
  records = [];
  article.replaceChildren();
});
window.addEventListener('pageshow', e => { if (e.persisted) setDocument(sample, true); });
setDocument(sample, true);
