import markdownit from './assets/markdown-it.min.mjs';
import { findReferences, verseRows, names } from './references.mjs';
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

const md = markdownit({html:false, breaks:true, linkify:false});
// Never request a URL embedded in a pasted document automatically.
md.renderer.rules.image = (tokens, i) =>
  md.utils.escapeHtml('〔图片：' + (tokens[i].content || '未命名') + '〕');
// Translate the parser's table alignment to static CSS classes before HTML parsing.
for (const tag of ['th','td']) {
  md.renderer.rules[tag + '_open'] = (tokens,i) => {
    const align = tokens[i].attrGet('style')?.split(':')[1];
    return ['left','center','right'].includes(align)
      ? '<' + tag + ' class="align-' + align + '">' : '<' + tag + '>';
  };
}
const attached = new WeakMap();
function markReferences(fragment) {
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement?.closest('code,pre,a') && /\d|[０-９一二三四五六七八九十百]/.test(node.data))
      nodes.push(node);
  }
  let count = 0;
  for (const node of nodes) {
    const refs = findReferences(node.data);
    if (!refs.length) continue;
    const replacement = document.createDocumentFragment();
    let offset = 0;
    for (const ref of refs) {
      const button = document.createElement('button');
      button.className = 'ref';
      button.textContent = node.data.slice(ref.start, ref.end);
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-label', '查看经文：' + ref.title);
      attached.set(button, ref);
      replacement.append(node.data.slice(offset, ref.start), button);
      offset = ref.end;
      count++;
    }
    replacement.append(node.data.slice(offset));
    node.replaceWith(replacement);
  }
  return count;
}

let timer;
function render() {
  clearTimeout(timer);
  timer = null;
  const source = input.value;
  const filled = !!source.trim();
  $('empty').hidden = filled;
  $('clear').hidden = !source;
  $('sample').hidden = !!source;
  $('count').textContent = source.replace(/\s/g,'').length + ' 字符';
  const tpl = document.createElement('template');
  tpl.innerHTML = md.render(source);
  for (const link of tpl.content.querySelectorAll('a')) {
    if (!/^https?:\/\//i.test(link.getAttribute('href') || '')) {
      link.replaceWith(...link.childNodes);
    } else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer nofollow';
    }
  }
  const count = markReferences(tpl.content);
  article.replaceChildren(tpl.content);
  $('ref-count').textContent = count ? count + ' 处经文' : '';
  $('hint').textContent = count ? '点击绿色出处，查看和合本经文' : '支持约 3:16、诗篇 23:1–6 等写法';
}

function switchPane(which) {
  document.body.dataset.pane = which;
  for (const item of ['read','source'])
    $('show-' + item).setAttribute('aria-pressed', String(which === item));
  if (which === 'read') {
    input.blur();
    if (timer) render();
  } else input.focus();
}
function setDocument(text, isSample = false) {
  document.body.toggleAttribute('data-sample', isSample);
  input.value = text;
  input.setSelectionRange(0, 0);
  input.scrollTop = 0;
  render();
  paper.scrollTop = 0;
  if (mobile.matches) switchPane(text ? 'read' : 'source');
}

let noticeTimer;
function notice(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3600);
}

async function paste() {
  try {
    const text = await navigator.clipboard.readText();
    if (text.trim()) setDocument(text);
    else notice('剪贴板中没有文字');
  } catch {
    if (mobile.matches) switchPane('source');
    input.focus();
    input.select();
    notice(mobile.matches ? '请在原文框内长按，选择「粘贴」' : '请在原文框内按 Ctrl / ⌘ + V 粘贴');
  }
}
document.querySelectorAll('.paste').forEach(button => button.addEventListener('click', paste));
document.addEventListener('paste', event => {
  if (dialog.open) return;
  const text = event.clipboardData?.getData('text/plain');
  if (!text) return;
  if (event.target === input && !document.body.hasAttribute('data-sample')) {
    // Keep native selection replacement and undo for corrections in the source field.
    if (mobile.matches) requestAnimationFrame(() => switchPane('read'));
    return;
  }
  event.preventDefault();
  setDocument(text);
});
input.addEventListener('input', () => {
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
  if (e.key === 'Escape' && !dialog.open) focusMode(false);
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
let activeRef;
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
async function openPassage(ref) {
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
  const content = document.createDocumentFragment();
  let chapter = 0;
  const multi = ref.parts.some(r => r.b.ch !== ref.parts[0].a.ch);
  for (const row of verseRows(data, ref)) {
    if (multi && chapter !== row.ch) {
      chapter = row.ch;
      content.append(element('h3', names[ref.book] + ' ' + chapter + (ref.book === 18 ? ' 篇' : ' 章')));
    }
    const p = document.createElement('p');
    const body = element('span', row.text);
    if (row.note) body.prepend(element('small', '和合本脚注 · 有古卷加'));
    p.append(element('span', row.number, 'num'), body);
    content.append(p);
  }
  $('verses').replaceChildren(content);
  $('verses').scrollTop = 0;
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
  activeRef = undefined;
  $('verses').replaceChildren();
  $('reference').textContent = '';
});

// No drafts, storage or URL parameters. Discard before a possible history snapshot.
window.addEventListener('pagehide', () => {
  if (dialog.open) dialog.close();
  clearTimeout(timer);
  input.value = '';
  article.replaceChildren();
});
window.addEventListener('pageshow', e => { if (e.persisted) setDocument(sample, true); });
setDocument(sample, true);
