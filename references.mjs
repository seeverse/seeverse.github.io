import lengths from './assets/lengths.mjs';

// In the same canonical order as the importer. A literal underscore means a space.
const books = `创世记 创 創世記 創 创世纪 創世紀 Genesis Gen
出埃及记 出 出埃及記 Exodus Exod Ex
利未记 利 利未記 Leviticus Lev
民数记 民 民數記 Numbers Num
申命记 申 申命記 Deuteronomy Deut Dt
约书亚记 书 約書亞記 書 Joshua Josh
士师记 士 士師記 Judges Judg
路得记 得 路得記 Ruth
撒母耳记上 撒上 撒母耳上 撒母耳記上 1_Samuel 1_Sam
撒母耳记下 撒下 撒母耳下 撒母耳記下 2_Samuel 2_Sam
列王纪上 王上 列王記上 列王紀上 列王记上 1_Kings 1_Kgs
列王纪下 王下 列王記下 列王紀下 列王记下 2_Kings 2_Kgs
历代志上 代上 歷代志上 1_Chronicles 1_Chr
历代志下 代下 歷代志下 2_Chronicles 2_Chr
以斯拉记 拉 以斯拉記 Ezra
尼希米记 尼 尼希米記 Nehemiah Neh
以斯帖记 斯 以斯帖記 Esther Esth
约伯记 伯 約伯記 Job
诗篇 诗 詩篇 詩 Psalms Psalm Ps Psa
箴言 箴 Proverbs Prov
传道书 传 傳道書 傳 Ecclesiastes Eccl
雅歌 歌 Song_of_Solomon Song_of_Songs Song
以赛亚书 赛 以賽亞書 賽 Isaiah Isa
耶利米书 耶 耶利米書 Jeremiah Jer
耶利米哀歌 哀 Lamentations Lam
以西结书 结 以西結書 結 Ezekiel Ezek
但以理书 但 但以理書 Daniel Dan
何西阿书 何 何西阿書 Hosea Hos
约珥书 珥 約珥書 Joel
阿摩司书 摩 阿摩司書 Amos
俄巴底亚书 俄 俄巴底亞書 Obadiah Obad
约拿书 拿 約拿書 Jonah
弥迦书 弥 彌迦書 彌 Micah Mic
那鸿书 鸿 那鴻書 鴻 Nahum Nah
哈巴谷书 哈 哈巴谷書 Habakkuk Hab
西番雅书 番 西番雅書 Zephaniah Zeph
哈该书 该 哈該書 該 Haggai Hag
撒迦利亚书 亚 撒迦利亞書 亞 Zechariah Zech
玛拉基书 玛 瑪拉基書 瑪 Malachi Mal
马太福音 太 馬太福音 Matthew Matt Mt
马可福音 可 馬可福音 Mark Mk
路加福音 路 Luke Lk
约翰福音 约 約翰福音 約 John Jn
使徒行传 徒 使徒行傳 Acts
罗马书 罗 羅馬書 羅 Romans Rom
哥林多前书 林前 哥林多前書 1_Corinthians 1_Cor
哥林多后书 林后 哥林多後書 林後 2_Corinthians 2_Cor
加拉太书 加 加拉太書 Galatians Gal
以弗所书 弗 以弗所書 Ephesians Eph
腓立比书 腓 腓立比書 Philippians Phil
歌罗西书 西 歌羅西書 Colossians Col
帖撒罗尼迦前书 帖前 帖撒羅尼迦前書 1_Thessalonians 1_Thess
帖撒罗尼迦后书 帖后 帖撒羅尼迦後書 帖後 2_Thessalonians 2_Thess
提摩太前书 提前 提摩太前書 1_Timothy 1_Tim
提摩太后书 提后 提摩太後書 提後 2_Timothy 2_Tim
提多书 多 提多書 Titus Tit
腓利门书 门 腓利門書 門 Philemon Phlm
希伯来书 来 希伯來書 來 Hebrews Heb
雅各书 雅 雅各書 James Jas
彼得前书 彼前 彼得前書 1_Peter 1_Pet
彼得后书 彼后 彼得後書 彼後 2_Peter 2_Pet
约翰一书 约一 約翰一書 約一 约壹 約壹 1_John 1_Jn
约翰二书 约二 約翰二書 約二 约贰 約貳 2_John 2_Jn
约翰三书 约三 約翰三書 約三 约叁 約參 3_John 3_Jn
犹大书 犹 猶大書 猶 Jude
启示录 启 啟示錄 啟 啓示錄 啓 Revelation Rev`.split('\n').map(line => line.split(' '));

export const names = books.map(row => row[0]);
const aliases = new Map();
books.forEach((row, id) => row.forEach(word => aliases.set(word.toLowerCase().replaceAll('_', ''), id)));
const pattern = books.flat().sort((a,b) => b.length - a.length).join('|').replaceAll('_', '[ \\t]*');
const number = '(?:[0-9]+|[零〇一二三四五六七八九十百两兩]+)';
const gap = '[ \\t\\u00a0\\u3000]*';
const bookPattern = new RegExp(`(?:${pattern})(?=》?${gap}(?:第${gap})?${number})`, 'gi');
const numeral = new RegExp(`${gap}(?:第${gap})?(${number})`, 'y');
const unit = /[ \t\u00a0\u3000]*([章篇:：﹕])/y;
const verseMark = /[ \t\u00a0\u3000]*[节節]/y;
const dash = /[ \t\u00a0\u3000]*(?:[-﹣－‑–—~～至到]|…{1,2})/y;
const separator = /[ \t\u00a0\u3000]*([,，、;；])/y;

function integer(raw) {
  if (/^\d/.test(raw)) return Number(raw);
  raw = raw.replace(/[两兩]/g, '二').replace(/〇/g, '零');
  if (/^[零一二三四五六七八九]{2,3}$/.test(raw))
    return Number(Array.from(raw, c => '零一二三四五六七八九'.indexOf(c)).join(''));
  if (!/^(?:一百零?)?(?:[一二三四五六七八九]?十)?[一二三四五六七八九]?$/.test(raw))
    return NaN;
  let value = 0, digit = 0;
  for (const c of raw) {
    if (c === '百' || c === '十') {
      value += (digit || 1) * (c === '百' ? 100 : 10);
      digit = 0;
    } else digit = '零一二三四五六七八九'.indexOf(c);
  }
  return value + digit;
}

// Read one coordinate without consuming the spaces or punctuation after it.
function coordinate(text, pos, implicitChapter) {
  function read(re) {
    re.lastIndex = pos;
    const match = re.exec(text);
    if (match) pos = re.lastIndex;
    return match;
  }
  const first = read(numeral);
  if (!first) return null;
  const n = integer(first[1]);
  const mark = read(unit)?.[1];
  if (mark) {
    const colon = !'章篇'.includes(mark);
    const chapterEnd = pos;
    if (!colon) read(/[ \t]*[:：]/y);
    const second = read(numeral);
    if (second) {
      const suffix = read(verseMark);
      // In “诗篇23篇，一天…” the following sentence is not a verse number.
      if (colon || suffix || /^\d/.test(second[1]))
        return { ch:n, v:integer(second[1]), pos, explicit:true };
    }
    if (colon) return null;
    return { ch:n, v:null, pos:chapterEnd, explicit:true };
  }
  // Traditional compact notation, e.g. 罗八28, 林前十三4–7.
  if (!/^\d/.test(first[1]) && /[0-9]/.test(text.charAt(pos))) {
    const second = read(numeral);
    read(verseMark);
    return {ch:n, v:integer(second[1]), pos, explicit:true};
  }
  const suffix = read(verseMark);
  if (suffix && !implicitChapter) return null;
  return implicitChapter ? {ch:implicitChapter, v:n, pos, explicit:!!suffix}
                         : {ch:n, v:null, pos, explicit:false};
}

function valid(book, point) {
  const max = lengths[book][point.ch - 1];
  return max && (point.v === null || (point.v >= 1 && point.v <= max));
}

function range(text, pos, book, implicit) {
  const a = coordinate(text, pos, implicit);
  if (!a || !valid(book, a)) return null;
  let b = a;
  dash.lastIndex = a.pos;
  if (dash.test(text)) {
    const tail = dash.lastIndex;
    numeral.lastIndex = tail;
    if (numeral.test(text)) {
      b = coordinate(text, tail, a.v === null ? null : a.ch);
      if (!b || !valid(book, b) || (a.v === null) !== (b.v === null) ||
          b.ch < a.ch || (b.ch === a.ch && b.v < a.v)) return null;
    }
  }
  if (/^[0-9a-zA-Z]/.test(text.charAt(b.pos))) return null;
  return {a, b, end:b.pos};
}

function label({a,b}) {
  const first = a.v === null ? String(a.ch) : `${a.ch}:${a.v}`;
  if (a === b) return first;
  const last = b.v === null ? b.ch : a.ch === b.ch ? b.v : `${b.ch}:${b.v}`;
  return `${first}–${last}`;
}

export function findReferences(raw) {
  const text = raw.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 65248));
  const found = [];
  bookPattern.lastIndex = 0;
  for (let match; (match = bookPattern.exec(text));) {
    let word = match[0].toLowerCase().replace(/[ \t]/g, '');
    if (/[a-z]/.test(word) && /[a-z0-9_]/i.test(text.charAt(match.index-1))) continue;
    let start = match.index;
    if (text[bookPattern.lastIndex] === '》') {
      if (text[start-1] !== '《') continue;
      start--;
      bookPattern.lastIndex++;
    } else if (/^[约約][一二三]$/.test(word) &&
               /^\d+(?![\d:：章])/.test(text.slice(bookPattern.lastIndex, bookPattern.lastIndex+6))) {
      // 约三16 refers to John 3:16; 约三 1:4 still refers to 3 John.
      word = word[0];
      bookPattern.lastIndex--;
    }
    const book = aliases.get(word);
    const single = lengths[book].length === 1;
    let part = range(text, bookPattern.lastIndex, book, single ? 1 : null);
    if (!part) continue;
    // “约 3 人”、“提前 2 天” and “但一切” are not scripture addresses.
    if (!part.a.explicit && !part.b.explicit) {
      const tail = text.slice(part.end,part.end + 12).trimStart().charAt(0);
      if (word.length === 1 && !'诗詩创創'.includes(word) && !single && part.a === part.b) continue;
      if (/[\u3400-\u9fff]/.test(tail) || /[零〇一二三四五六七八九十百两兩]/.test(text.charAt(part.end-1))) continue;
    }
    const parts = [part];
    while (true) {
      separator.lastIndex = part.end;
      const sep = separator.exec(text);
      if (!sep) break;
      const next = range(text, separator.lastIndex, book, part.b.v === null ? null : part.b.ch);
      if (!next || (!next.a.explicit && (';；'.includes(sep[1]) ||
          /[\u3400-\u9fff]/.test(text.charAt(next.end))))) break;
      parts.push(next);
      part = next;
    }
    const title = names[book] + ' ' + parts.map(label).join('，') +
                  (parts.every(r => r.a.v === null) ? (book === 18 ? '篇' : '章') : '');
    found.push({start, end:part.end, book, title, parts});
    bookPattern.lastIndex = part.end;
  }
  return found;
}

// One row per printed unit, even when several requested numbers share it.
export function* verseRows(bible, {book,parts}) {
  const seen = new Set();
  for (const {a,b} of parts) {
    for (let ch = a.ch; ch <= b.ch; ch++) {
      const chapter = bible[book][ch - 1];
      const first = ch === a.ch ? a.v ?? 1 : 1;
      const last = ch === b.ch ? b.v ?? chapter.length : chapter.length;
      for (let n = first; n <= last; n++) {
        let from = n, to = n;
        while (from > 1 && chapter[from - 1] === null) from--;
        while (chapter[to] === null) to++;
        const key = ch + ':' + from;
        if (seen.has(key)) continue;
        seen.add(key);
        const entry = chapter[from - 1];
        yield {ch, from, to, number:from === to ? String(from) : `${from}–${to}`,
               text:entry.note ?? entry, note:!!entry.note};
      }
    }
  }
}

// Stop at the first omitted row; never expand the rest of a long range.
// A printed bridge is indivisible and consumes every number it covers.
export function previewPassage(bible, ref) {
  const rows = [];
  let count = 0;
  for (const row of verseRows(bible, ref)) {
    const span = row.to - row.from + 1;
    if (count + span > 10) return {rows, count, truncated:true};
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
