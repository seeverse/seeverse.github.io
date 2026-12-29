import lengths from './assets/lengths.mjs?v=f2bc0e50cf86c233';

import core from './reference-core.mjs?v=983c57d864efaacb';
import { createArticleResolver } from './article-context.mjs?v=d92b4aa8b250488b';

export const names = core.books.map(row => row[0]);
export const shortNames = core.books.map(row => row[1]);
export const findReferences = core.createScanner(lengths);
let resolver;
export function resolveArticle(...args) {
  resolver ??= createArticleResolver(core,lengths,findReferences);
  return resolver(...args);
}

// Parse a single original citation against a proposed address, validating
// all its endpoints. Never retarget adjacent text or rewrite the Markdown.
let choices;
export function retarget(site,place) {
  const {book,ch}=place||{};
  if(!site || !Number.isInteger(book) || !Number.isInteger(ch) || !lengths[book]?.[ch-1] ||
    (site.fixed && site.ch!==ch))return;
  choices??=core.createScanner(lengths,{profile:'study'});
  const token=site.coordinate??site.raw;
  const [r]=choices(token,{home:book,chapter:ch});
  if(!r || r.book!==book || r.start!==0 || r.end!==token.length || r.parts[0].a.ch!==ch)return;
  return {...r,site,implied:true};
}
export function addChoices(blocks,picks) {
  let id=0;
  for(const {text,refs} of blocks)for(let i=0;i<refs.length;i++){
    const r=refs[i];
    if(r.reading || r.groupParts)continue;
    const raw=text.slice(r.start,r.end);
    const fixed=/[:：﹕章篇]/.test(raw);
    if(!r.implied && !/^[0-9０-９]/.test(raw) || !fixed && !/[节節]$/.test(raw))continue;
    const site={id:id++,raw,fixed,book:r.book??r.bookHint,ch:r.parts?.[0].a.ch??r.chapterHint};
    if(r.volumes){site.volumes=r.volumes;site.coordinate=r.coordinate;}
    const replacement=picks.has(site.id) && retarget(site,picks.get(site.id));
    refs[i]=replacement?{...replacement,start:r.start,end:r.end}:{...r,site};
  }
}

// One row per printed unit, even when several requested numbers share it.
export function* verseRows(bible, {book,parts}) {
  const seen = new Set();
  for (const {a,b} of parts) {
    for (let ch = a.ch; ch <= b.ch; ch++) {
      const chapter = bible[book]?.[ch - 1] ?? [];
      const first = ch === a.ch ? a.v ?? 1 : 1;
      const last = ch === b.ch ? b.v ?? lengths[book][ch-1] : lengths[book][ch-1];
      for (let n = first; n <= last; n++) {
        let from = n, to = n;
        while (from > 1 && chapter[from - 1] === null) from--;
        while (chapter[to] === null) to++;
        const key = ch + ':' + from;
        if (seen.has(key)) continue;
        seen.add(key);
        const entry = chapter[from - 1];
        yield {ch, from, to, number:from === to ? String(from) : `${from}–${to}`,
               text:entry?.note ?? entry, note:!!entry?.note};
      }
    }
  }
}

// Stop at the first omitted row; never expand the rest of a long range.
// A printed bridge is indivisible and consumes every number it covers.
export const MAX_PREVIEW_VERSES = 10;
export function previewPassage(bible, ref, limit=MAX_PREVIEW_VERSES) {
  if(!Number.isInteger(limit)||limit<1||limit>MAX_PREVIEW_VERSES)limit=MAX_PREVIEW_VERSES;
  const rows = [];
  let count = 0;
  for (const row of verseRows(bible, ref)) {
    const span = row.to - row.from + 1;
    if (count + span > limit) {
      // Never split the words of a merged first verse in a one-verse preview.
      if (!rows.length && span<=MAX_PREVIEW_VERSES) { rows.push(row); count+=span; continue; }
      return {rows, count, truncated:true};
    }
    rows.push(row);
    count += span;
  }
  return {rows, count, truncated:false};
}

// Same clipboard layout as the V25 scripture window: no inline numbers,
// separate chapter citations, three dots only between disjoint runs.
export function clipboardQuote(book, rows) {
  const chapters = new Map();
  for (const row of [...rows].sort((a,b) => a.ch - b.ch || a.from - b.from)) {
    if (!chapters.has(row.ch)) chapters.set(row.ch, []);
    const runs = chapters.get(row.ch);
    const text = row.note ? '（有古卷加：' + row.text + '）' : row.text;
    const last = runs.at(-1);
    if (last && last.to + 1 === row.from) {
      last.to = row.to;
      last.text += text;
    } else runs.push({from:row.from, to:row.to, text});
  }
  return [...chapters].map(([ch,runs]) => {
    const address = runs.map(r => r.from === r.to ? r.from : r.from + '-' + r.to).join(',');
    const text = runs.map(r => r.text).join('...');
    return text + '\n( ' + names[book] + ' ' + ch + ':' + address + ' 和合本 )';
  }).join('\n\n');
}
