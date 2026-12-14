import markdownit from './assets/markdown-it.min.mjs';
import {findReferences, previewPassage} from './references.mjs';

export const INPUT_LIMIT = 100_000;
export const COPY_LIMIT = 200_000;

// Count Unicode code points including spaces and line breaks, not UTF-16 halves.
export function characters(text, stop = Infinity) {
  let count = 0;
  for (const char of text) if (++count > stop) break;
  return count;
}

const md = markdownit({html:false, breaks:true, linkify:false});
const escape = md.utils.escapeHtml;
md.renderer.rules.image = (tokens, i) =>
  escape('〔图片：' + (tokens[i].content || '未命名') + '〕');
for (const tag of ['th','td']) {
  md.renderer.rules[tag + '_open'] = (tokens,i) => {
    const align = tokens[i].attrGet('style')?.split(':')[1];
    return ['left','center','right'].includes(align)
      ? '<' + tag + ' class="align-' + align + '">' : '<' + tag + '>';
  };
}

// In the pinned markdown-it build the first inline rule scans literal text.
// Stop it just before a reference. Markdown-it still owns code, images, URLs,
// links, escapes and delimiter balancing. Never re-parse inserted scripture.
const scanText = md.inline.ruler.getRules('')[0];
md.inline.ruler.at('text', (state, silent) => {
  if (silent || state.linkLevel) return scanText(state, silent);
  if (!state.addresses) {
    state.addresses = findReferences(state.src);
    state.nextAddress = 0;
  }
  while (state.addresses[state.nextAddress]?.start < state.pos) state.nextAddress++;
  const ref = state.addresses[state.nextAddress];
  if (!ref || ref.end > state.posMax) return scanText(state, false);
  if (ref.start === state.pos) {
    const token = state.push('verse_ref', '', 0);
    token.content = state.src.slice(ref.start, ref.end);
    token.meta = {ref};
    state.nextAddress++;
    state.pos = ref.end;
    return true;
  }
  const end = state.posMax;
  state.posMax = ref.start;
  const scanned = scanText(state, false);
  state.posMax = end;
  return scanned;
});

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

// Rich editors may paste Markdown as literal text. Give them a separate,
// self-contained rendering of the exact export, never the live reader DOM.
const rich = markdownit({html:false, breaks:true, linkify:false});
rich.renderer.rules.image = md.renderer.rules.image;
rich.validateLink = url => /^https?:\/\//i.test(url) && md.validateLink(url);
const renderCode = rich.renderer.rules.code_inline;
rich.renderer.rules.code_inline = (tokens,i,...args) => {
  const body = tokens[i].content;
  if (!SUPERSCRIPT.includes(body[0]) || !tokens[i-1]?.content.endsWith('〔') ||
      !tokens[i+1]?.content.startsWith('〕')) return renderCode(tokens,i,...args);
  // Keep <code> as a fallback for importers that remove inline colors.
  return '<code style="font-family:inherit;white-space:normal">' +
    '<span style="background-color:#fff2cc;color:#85431c;font-weight:400">' +
    escape(body) + '</span></code>';
};

export function richClipboardHtml(markdown) {
  return rich.render(markdown).trim();
}

function passageText(data, ref) {
  const {rows,truncated} = previewPassage(data,ref);
  const multi = rows.some(r => r.ch !== rows[0].ch);
  const text = rows.map(r => {
    const number = (multi ? r.ch + ':' : '') + r.number;
    const label = number.replace(/\d/g, d => SUPERSCRIPT[d]);
    return label + '\u202f' + (r.note ? '〔和合本脚注 · 有古卷加〕' : '') + r.text;
  }).join(' ');
  return '〔' + text + (truncated ? '……' : '') + '〕';
}

md.renderer.rules.verse_ref = (tokens, i) => {
  const {content,meta} = tokens[i];
  const button = '<button class="ref" aria-haspopup="dialog" aria-label="查看经文：' +
    escape(meta.ref.title) + '">' + escape(content) + '</button>';
  return meta.extra ? button + '<span class="inline-verse">' + escape(meta.extra) + '</span>' : button;
};

// Source offsets let us splice *only* the insertions into the original Markdown.
// Matching an entire inline line avoids confusing identical text in code or links.
// In tables markdown-it strips the backslash before an escaped pipe.
function tableLine(line, start) {
  let text = '';
  const positions = [start];
  for (let i=0; i<line.length; i++) {
    if (line[i] === '\\' && line[i+1] === '|') i++;
    text += line[i];
    positions.push(start+i+1);
  }
  return {text, positions, cursor:0};
}

function mapReferences(source, tokens, data) {
  const lines = source.replace(/\0/g,'\uFFFD').split('\n');
  const starts = [];
  let offset = 0;
  for (const line of lines) { starts.push(offset); offset += line.length + 1; }
  const records = [];
  const cache = new Map();
  let table;
  for (const token of tokens) {
    if (token.type === 'tr_open') {
      const line = token.map[0];
      table = tableLine(lines[line],starts[line]);
    }
    if (token.type === 'tr_close') table = null;
    if (token.type !== 'inline' || !token.content) continue;
    const cell = table ? table.text.indexOf(token.content,table.cursor) : -1;
    if (table && cell !== -1) table.cursor = cell + token.content.length;
    if (!token.children.some(child => child.type === 'verse_ref')) continue;
    const offsets = [];
    let relative = 0;
    if (!table) {
      let line = token.map[0];
      for (const segment of token.content.split('\n')) {
        const left = lines[line]?.indexOf(segment) ?? -1;
        offsets.push({start:relative, absolute:left < 0 ? -1 : starts[line]+left});
        relative += segment.length + 1;
        line++;
      }
    }
    let n = 0;
    for (let i=0;i<token.children.length;i++) {
      const child = token.children[i];
      if (child.type !== 'verse_ref') continue;
      const record = child.meta;
      const {ref} = record;
      records.push(record);
      if (!data) continue;
      while (offsets[n+1]?.start <= ref.start) n++;
      let at = table ? (cell < 0 ? -1 : table.positions[cell + ref.end])
        : offsets[n].absolute < 0 ? -1 : offsets[n].absolute + ref.end - offsets[n].start;
      if (!at || source.slice(at-child.content.length,at) !== child.content) at = -1;
      // Place an expansion after **, _, ~~ etc. when the label ends the span.
      for (let j=i+1; at>=0 && j<token.children.length;j++) {
        const next = token.children[j];
        if (next.type === 'text' && !next.content) continue;
        if (next.nesting !== -1 || !next.markup || !source.startsWith(next.markup,at)) break;
        at += next.markup.length;
      }
      record.at = at;
      // Recognize code spans and the earlier bold/plain exports on re-paste.
      if (at >= 0 && source[at] === '〔') {
        let digit = at + 1;
        if (source[digit] === '`') digit++;
        else if (source.startsWith('**',digit)) digit += 2;
        if (SUPERSCRIPT.includes(source[digit])) continue;
      }
      if (!cache.has(ref.title)) cache.set(ref.title,passageText(data,ref));
      record.extra = cache.get(ref.title);
    }
  }
  return records;
}

export function parseDocument(source, data = null) {
  const tokens = md.parse(source,{});
  const records = mapReferences(source,tokens,data);
  const html = md.renderer.render(tokens,md.options,{});
  return {html, records};
}

// No HTML conversion or reserialization. Only splice in generated code spans.
export function copyMarkdown(source, records) {
  let count = characters(source,COPY_LIMIT), at = 0;
  if (count > COPY_LIMIT) return {error:'length'};
  const pieces = [];
  for (const record of records) {
    if (!record.extra) continue;
    if (!(record.at > at && record.at <= source.length)) return {error:'position'};
    // Outside brackets separate the ticks from adjacent user code. Code spans
    // take literal text; the bundled edition has no backticks or table pipes.
    const extra = '〔`' + record.extra.slice(1,-1) + '`〕';
    count += characters(extra,COPY_LIMIT-count);
    if (count > COPY_LIMIT) return {error:'length'};
    pieces.push(source.slice(at,record.at),extra);
    at = record.at;
  }
  pieces.push(source.slice(at));
  return {text:pieces.join(''),count};
}
