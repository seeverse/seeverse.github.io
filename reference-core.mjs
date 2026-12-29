// Pure coordinate and prose grammar. The caller owns the edition and context.
// Generated into V25Words by tools/sync-reference-core.mjs. The typed field
// accepts a book resolver; the article scanner only indexes explicit aliases.
function createReferenceCore(){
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
雅歌 歌 Song_of_Songs Song_of_Solomon Song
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
  // First English name is the display name used by the main finder.
  const english=books.map(row=>row.find(w=>/[a-z]/i.test(w)).replaceAll('_',' '));
  const hanDigits='〇零一二两兩三四五六七八九十百';
  const nums='〇一二三四五六七八九';
  function decimal(value){
    if(!value)return undefined;
    if(/^\d+$/.test(value))return +value;
    const s=value.replace(/[零]/g,'〇').replace(/[两兩]/g,'二');
    if(!/[十百]/.test(s))return +[...s].map(c=>nums.indexOf(c)).join('');
    if(!/^(?:[一二三四五六七八九]百(?:〇[一二三四五六七八九]|[一二三四五六七八九]十[一二三四五六七八九]?)?|[一二三四五六七八九]?十[一二三四五六七八九]?)$/u.test(s))return NaN;
    const [,a,b,c]=/^(?:([一二三四五六七八九])百)?(?:([一二三四五六七八九]?)十)?〇?([一二三四五六七八九])?$/u.exec(s);
    return (a?nums.indexOf(a)*100:0)+(b===undefined?0:(b?nums.indexOf(b):1)*10)+(c?nums.indexOf(c):0);
  }
  const ordinal={decimal,hanDigits,pattern:'(?:[0-9]{1,3}|['+hanDigits+']{1,6})',characters:'0-9'+hanDigits};

  const {pattern:number}=ordinal;
  const ord=String.raw`(?:第\s*)?(`+number+')';
  const gap=String.raw`\s*(?:[-–—−~〜]+|至|到)\s*`;
  const verse=ord+String.raw`\s*节?`;
  const separator=String.raw`\s*(?:[:章篇]\s*|章\s*的\s*)`;
  const localAddress=new RegExp('^'+ord+'(?:'+separator+verse+'|\\s*[章篇])?$','u');
  const singleVerse=new RegExp('^'+verse+'$','u');
  const rangeSplit=new RegExp(gap,'u');
  const verseRange=new RegExp('^'+verse+'(?:'+gap+verse+')?$','u');
  const spacedAddress=new RegExp('^('+number+')\\s+('+number+')(?:(?:\\s+|'+gap+')('+number+'))?$','u');
  const chapterSpan=new RegExp('^'+ord+'\\s*[章篇]?'+gap+ord+'\\s*[章篇]?$','u');
  const positive=n=>Number.isSafeInteger(n)&&n>=1&&n<=999;

  function point(ch,verse){
    return {ch:decimal(ch),lo:decimal(verse)};
  }
  // Resolve the book prefix first: a title can end in a numeral (e.g. 约一).
  // Returning an unverified point also allows the finder to offer completions.
  function start(value,defaultCode,resolve){
    const text=value.trim();
    const local=defaultCode&&localAddress.exec(text);
    if(local)return {code:defaultCode,...point(local[1],local[2])};
    for(let i=Math.min(text.length-1,40);i>0;i--){
      const tail=localAddress.exec(text.slice(i).trimStart());if(!tail)continue;
      const code=resolve(text.slice(0,i).trim().replace(/^[《〈]|[》〉]$/gu,''));
      if(!code||Array.isArray(code)&&!code.length)continue;
      return {code,...point(tail[1],tail[2])};
    }
    return null;
  }
  // Both profiles validate complete endpoints and direction. The edition
  // decides which verses exist (cmn-cu89s and the print differ in 3 chapters).
  function span(first,last,exists){
    const {code,ch,lo}=first,endCh=last.ch,hi=last.lo;
    if(code==null||code===''||last.code!==code||!positive(ch)||!positive(endCh)||endCh<ch||
       (lo==null)!==(hi==null)||lo!=null&&(!positive(lo)||!positive(hi)||ch===endCh&&hi<lo))return null;
    const ref=lo==null?{code,ch}:{code,ch,lo,hi};
    if(endCh!==ch)ref.endCh=endCh;
    return exists(ref)?ref:null;
  }
  const digits=text=>text.replace(/[０-９]/g,d=>String.fromCharCode(d.charCodeAt(0)-65248));
  const aliasKey=name=>name.toLowerCase().replace(/[ \t_]/g,'');
  const bookPattern=()=>books.flat().sort((a,b)=>b.length-a.length).join('|').replaceAll('_','[ \\t]*');
  const aliases=()=>new Map(books.flatMap((row,id)=>row.map(word=>[aliasKey(word),id])));
  const core = {books,english,aliases,aliasKey,bookPattern,ordinal,digits,point,start,span,positive,
          singleVerse,rangeSplit,verseRange,spacedAddress,chapterSpan};
  core.createScanner = (lengths,options) => createReferenceScanner(core,lengths,options);
  return core;
}

// One recognition pass for article links, Q&A and validated bulk import.
// Build the regular expressions only when an entry point requests a scanner.
// Chapter sizes are indexed by canonical book order, never the displayed page.
function createReferenceScanner(core,lengths,{profile='article',extraAliases=[],validate}={}) {
  const {books,aliasKey,ordinal:{decimal:integer}} = core;
  const names = books.map(row => row[0]);
  const aliases = core.aliases();
  const study = profile === 'study', batch = profile === 'batch';
  const article=profile==='article';
  const additions = [];
  for (const [name,id] of extraAliases) {
    if (id == null || aliases.has(aliasKey(name))) continue;
    aliases.set(aliasKey(name),id);
    additions.push(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  }
  // Long Gospel stems must win over 加 (Galatians) at the end of 路加.
  if (article) names.forEach((name,i)=>{
    if (!name.endsWith('福音')) return;
    const stem=name.slice(0,-2);
    aliases.set(stem,i);additions.push(stem);
  });
  const pattern = [core.bookPattern(),...additions.sort((a,b)=>b.length-a.length)].join('|');
  const han = '['+core.ordinal.hanDigits+']+';
  const number = '(?:[0-9]+|'+han+')';
  const gap = '[ \\t\\u00a0\\u3000]*';
  // Only a full Chinese book name may set the article default. A short alias
  // is local to its explicit citation, including any immediate continuations.
  const full = books.flatMap(row=>row.filter(w=>w.length===row[0].length && /^[\p{Script=Han}]+$/u.test(w))).join('|');
  const fullName = new RegExp('^(?:'+full+')$');
  const head = '(?=》?'+(article?'(?:\\.(?=[ \\t]+[0-9]+[:：]))?':'')+gap+'(?:第'+gap+')?'+number+')';
  const ordinal = '(?:第'+gap+')?'+core.ordinal.pattern;
  // Bound the optional lookahead for lists like 第2、3节 on untrusted long prose.
  const listTail = '(?:'+gap+'[-–—至到，,、和及]'+gap+ordinal+'){0,24}'+gap;
  const verseLook = '(?='+ordinal+listTail+'[节節])';
  // Q&A has a known home chapter. These are additional starting tokens for
  // the same cursor, not an independent regex scan over already parsed prose.
  const local = '(?<![0-9:：'+core.ordinal.hanDigits+'])('+ordinal+')(?='+listTail+'[章篇节節])';
  const relative = '(上一章|前一章|前章|下一章|后一章|后章|本章)(?:'+gap+'(?:的'+gap+')?'+verseLook+')?';
  const bookPattern = new RegExp('('+full+')|(?:'+pattern+')'+head+
    '|(?<![a-z0-9_/.])([0-9]{1,3})(?='+gap+'[:：﹕]'+gap+'[0-9])'+
    (study?'|'+relative+'|'+local:''),'gi');
  const detached = study && new RegExp('('+full+')[》〉]?'+gap+
    '(?:的(?:相关|平行|对应|相关的)?(?:记载|经文|叙事))?'+gap+'[(（]'+gap+'(?:参见|如|参|见)?'+gap+'$','i');
  const nearby = /^[ \t]*(?:[、,，;；/]|和|及|与|另见|参见|参|见)+[ \t]*$/u;
  const localVerse = new RegExp(verseLook,'y');
  const repeatedBook = new RegExp(gap+'《?('+pattern+')》?(?='+gap+'(?:第'+gap+')?'+number+')','iy');
  const timeLead = /(?:凌晨|上午|中午|下午|晚上|傍晚|清晨|会议|會議|时间|時間|今天|明天|今晚|开会|開會|(?:比例|比分)(?:为|是)?|[大预預相签簽合]约|[大預相簽合]約)\s*[:：﹕]?\s*$/;
  const timeTail = study ? /^[ \t]*(?:点钟|分钟|开会|开场|左右|[ap]m\b)/i : /^[ \t]*(?:点钟|分钟|开会|开场|开始|结束|左右|[ap]m\b)/i;
  const numeral = new RegExp(`${gap}(?:第${gap})?(${number})`, 'y');
  const unit = /[ \t\u00a0\u3000]*([章篇:：﹕])/y;
  const verseMark = /[ \t\u00a0\u3000]*[节節]/y;
  // Pasted text can contain a minus sign, figure dash or double rule. Only
  // interpret these at an address boundary; never rewrite the user's article.
  const dash = /[ \t\u00a0\u3000]*(?:[-\u2010-\u2015−﹘﹣－⸺⸻─━]{1,2}|[~～〜至到]|…{1,2})/y;
  const separator = batch ? /[ \t\u00a0\u3000]*([,，、和及;；])/y : /[ \t\u00a0\u3000]*([,，、和及])/y;
  const afterSeparator = new RegExp(gap,'y');
  const measure = /[类類题題项項组組课課周年月日時时次点款]/;
  const countWord = /[分人个個岁歲种種位天]/;

  // Typed searches may resolve partial names, sounds, initials and condensed
  // digits. None of those are aliases here. Common words require stronger
  // evidence: 但7:1 is a citation, 但第7章 is ordinary prose, even after 箴言.
  const common = /^(?:[但可太来來约約利得出书書路加多传傳拉门門伯何歌拿摩该該结結代民士]|提前)$/u;
  const continuation = new RegExp(gap+(article?'[;；与與]':'[;；]')+gap+
    '(?=(?:第'+gap+')?(?:'+number+gap+'[:：﹕章篇]|'+han+'[0-9]))','y');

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
    const numberEnd = pos;
    const mark = read(unit)?.[1];
    if (mark) {
      const colon = !'章篇'.includes(mark);
      const chapterEnd = pos;
      if (!colon) read(/[ \t]*[:：的]/y);
      const second = read(numeral);
      // A prose colon after an implicit verse number does not begin a
      // cross-chapter address, even if the following sentence starts with 一.
      if (colon && implicitChapter && second && /^\d/.test(first[1]) &&
          !/^\d/.test(second[1]) && /[\u3400-\u9fff、]/.test(text.charAt(pos)))
        return {ch:implicitChapter,v:n,pos:numberEnd,explicit:false};
      if (second && (study && colon || !measure.test(text.charAt(pos)))) {
        const suffix = read(verseMark);
        // In “诗篇23篇，一天…” the following sentence is not a verse number.
        dash.lastIndex = pos;
        if (colon || suffix || /^\d/.test(second[1]) || dash.test(text)) {
          const p=core.point(first[1],second[1]);
          return {ch:p.ch, v:p.lo, pos, explicit:true};
        }
      }
      // In 3:16–18：评注 the second colon is punctuation, not a new chapter.
      if (colon) return implicitChapter && !/^\s*[0-9]/.test(text.slice(chapterEnd,chapterEnd+12))
        ? {ch:implicitChapter,v:n,pos:numberEnd,explicit:false} : null;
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

  function exists({code,ch,lo,endCh=ch,hi}) {
    if (validate) return validate({code,ch,lo,endCh,hi});
    const sizes = lengths[code];
    return sizes[ch-1] && sizes[endCh-1] && (lo == null || lo <= sizes[ch-1] && hi <= sizes[endCh-1]);
  }

  function range(text, pos, book, implicit, cursor) {
    const a = coordinate(text, pos, implicit);
    if (!a) return null;
    if (batch && cursor) cursor.lastIndex = a.pos;
    let b = a, namedEnd = false;
    dash.lastIndex = a.pos;
    if (dash.test(text)) {
      if (cursor) cursor.lastIndex = dash.lastIndex;
      repeatedBook.lastIndex = dash.lastIndex;
      const repeated = repeatedBook.exec(text);
      const tail = repeated ? repeatedBook.lastIndex : dash.lastIndex;
      numeral.lastIndex = tail;
      const last = numeral.exec(text);
      // "1:1——一起来看" is a comment, not a range ending at 一.
      const prose = last && !repeated && !/^\d/.test(last[1]) &&
        !/^[章篇节節]/.test(text.charAt(numeral.lastIndex)) &&
        /[\u3400-\u9fff]/.test(text.charAt(numeral.lastIndex)) &&
        /(?:[—―⸺⸻─━]|--)/.test(text.slice(a.pos,tail));
      if (last && !prose) {
        b = coordinate(text, tail, repeated ? (lengths[book].length===1 ? 1 : null) : a.v === null ? null : a.ch);
        if (cursor) cursor.lastIndex = b?.pos ?? numeral.lastIndex;
        if (repeated && aliases.get(aliasKey(repeated[1])) !== book) return null;
        if (repeated) namedEnd = fullName.test(repeated[1]);
        if (!b) return null;
      } else if (batch || /^\s*[-\u2010-\u2013−﹣－~～〜至到]\s*(?:$|[，。；：、)）])/u.test(text.slice(a.pos,a.pos+16))) return null;
    }
    if (batch && /^(?:\.\d|[:：﹕]\s*(?:[:：﹕]|$))/.test(text.slice(b.pos,b.pos+24))) return null;
    // Study notes may indicate a half verse as 14:17a or 14:17b.
    // Keep its letter as ordinary text, never swallow an English word.
    const halfVerse = study && b.v != null && /^[abc](?![0-9a-z])/i.test(text.slice(b.pos,b.pos+2));
    if ((!halfVerse && /^[0-9a-zA-Z]/.test(text.charAt(b.pos))) || /^[ \t\u00a0\u3000]*[:：﹕][ \t\u00a0\u3000]*\d/.test(text.slice(b.pos,b.pos+20))) return null;
    if (!core.span({code:book,ch:a.ch,lo:a.v},{code:book,ch:b.ch,lo:b.v},exists)) return null;
    return {a, b, end:b.pos, namedEnd};
  }

  function label({a,b}) {
    const first = a.v === null ? String(a.ch) : `${a.ch}:${a.v}`;
    if (a === b) return first;
    const last = b.v === null ? b.ch : a.ch === b.ch ? b.v : `${b.ch}:${b.v}`;
    return `${first}–${last}`;
  }

  function findReferences(raw, context = {}, {splitChapters=false, inlineEnds} = {}) {
    // Hide URLs before book/context recognition, preserving original UTF-16
    // offsets. SeeVerse separately hides Markdown links and code spans.
    const text = core.digits(raw).replace(/(?:https?:\/\/|www\.)[^\s<>"'）)，。；\0]+/gi,s=>'\0'.repeat(s.length));
    const found = [];
    bookPattern.lastIndex = 0;
    let follow = null;
    const home = study ? context.home : undefined;
    // An article can introduce a passage for local exposition. Its short
    // name never becomes the document default. Limit inheritance to the
    // named chapters (800 UTF-16 units), nearby exposition (220 units,
    // 400 after a repeated citation from the same book)
    // and non-parenthetical cues. Only a full name can outlive that scope.
    const offset = article ? context.offset || 0 : 0;
    if (article) context.offset=offset+text.length+1;
    while (true) {
      const carried = follow;
      follow = null;
      const match = carried ? {index:carried.start,0:'',2:true} : bookPattern.exec(text);
      if (!match) break;
      const relativeWord = match[3], localNumber = match[4];
      const bare = !!(match[2] || relativeWord || localNumber);
      let word = aliasKey(match[0]);
      if (match[1] && home == null) {
        context.book = aliases.get(word);
        if(article){delete context.topic;delete context.namedChapter;}
      }
      const left = text.slice(Math.max(0,match.index-40),match.index);
      // A label colon can touch the chapter ("经文：1:1"). Don't start
      // midway through 12:34:56 or a rejected coordinate; a numbered
      // question label is separate from the address which follows it.
      if (bare && /(?:[问問題题答例]|Question|Q)\s*$/i.test(left) &&
          /^\s*[:：﹕]\s*\d+\s*[:：﹕]\s*\d/.test(text.slice(bookPattern.lastIndex,bookPattern.lastIndex+20))) continue;
      if (bare && !carried && /[a-z][a-z.]*[ \t]+$/i.test(left)) continue;
      if (bare && /\d\s*[:：﹕]\s*$/.test(left) &&
          !/(?:[问問題题答例]|Question|Q)\s*\d+\s*[:：﹕]\s*$/i.test(left)) continue;
      if (/[a-z]/.test(word) && /[a-z0-9_]/i.test(text.charAt(match.index-1))) continue;
      let start = match.index;
      if (!bare && text[bookPattern.lastIndex] === '》') {
        if (text[start-1] !== '《') continue;
        start--;
        bookPattern.lastIndex++;
      } else if (/^[约約][一二三]$/.test(word) &&
                 /^\d+(?![\d:：章])/.test(text.slice(bookPattern.lastIndex, bookPattern.lastIndex+6))) {
        // 约三16 refers to John 3:16; 约三 1:4 still refers to 3 John.
        word = word[0];
        bookPattern.lastIndex--;
      }
      // Conjunctions are not book abbreviations. Re-enter at the chapter
      // token so a Q&A can use its own home, even beyond Daniel's chapter 12.
      const prompted = /[参见如按读照据例《(（、]\s*$/u.test(left);
      if (study && home != null && word === '但' && !prompted &&
          /^\s*(?:第|[0-9一二三四五六七八九十百:：章篇节第–—\s-]+(?:却|又|则|也|仍|并|指出))/.test(
            text.slice(bookPattern.lastIndex,bookPattern.lastIndex+30))) continue;
      let book = bare ? carried?.book ?? home ?? context.book : aliases.get(word);
      const topic=article && context.topic;
      // Do not salvage the trailing 书 of an unrecognised title as Joshua.
      if (article && !bare && /^[书書]$/.test(word) && /[亚亞本此该該]$/.test(left)) {
        context.topic={skip:true,at:offset+start};
        continue;
      }
      if (article && bare && !carried) {
        if (/[代王撒]$/.test(left)) continue; // 上 / 下 not specified
        const age=offset+start-(topic?.at ?? -Infinity);
        if (topic?.skip && age<48) continue;
        if (age<=800 && !topic.skip && (topic.chapters.has(+match[2]) ||
            (topic.lesson && age<=(topic.repeated?400:220) && context.namedChapter!==+match[2]))) book=topic.book;
      }
      let chapter = context.chapter, pos = bare ? start : bookPattern.lastIndex;
      if(article && !bare && text[pos]==='.' && /^\.[ \t]+\d+[:：]/.test(text.slice(pos,pos+20))) pos++;
      let localWhole = false;
      if (study && bare && !carried) {
        const previous = found.at(-1);
        if (relativeWord) {
          book = home;
          chapter += relativeWord === '本章' ? 0 : /^[前上]/.test(relativeWord) ? -1 : 1;
          pos = bookPattern.lastIndex;
          localVerse.lastIndex = pos;
          localWhole = !localVerse.test(text);
          if (localWhole && relativeWord === '本章') continue;
        } else if (previous && nearby.test(text.slice(previous.end,start))) {
          book = previous.book;
          chapter = previous.parts.at(-1).b.ch;
        } else {
          const hint = detached.exec(left);
          if (hint) book = aliases.get(aliasKey(hint[1]));
        }
        // “前两章” counts chapters; it does not name chapter two.
        if (localNumber && !localNumber.startsWith('第') && /[前后头共这那]$/.test(left)) continue;
      }
      const sizes = lengths[book];
      if (!sizes) continue;
      const single = sizes.length === 1;
      // “引出第4节”/“为何第3节” are local verses, not a malformed
      // explicit reference to Exodus/Hosea. “本书” is not Joshua either.
      if (study && home != null && !bare && !single && word.length === 1 && !prompted) {
        localVerse.lastIndex = pos;
        if (localVerse.test(text) || /^[书書]$/.test(word) && /[本此该該]$/.test(left)) continue;
      }
      let implicit = single ? 1 : null;
      if (localNumber || relativeWord) {
        localVerse.lastIndex = pos;
        implicit = localVerse.test(text) ? chapter : null;
      }
      let part;
      if (localWhole) {
        if (!sizes[chapter-1]) continue;
        const a = {ch:chapter,v:null,pos,explicit:true};
        part = {a,b:a,end:pos};
      } else part = range(text, pos, book, implicit, bookPattern);
      if (!part) {
        // Do not reinterpret the numbers of a rejected explicit reference.
        numeral.lastIndex = pos;
        if (numeral.test(text)) {
          bookPattern.lastIndex = Math.max(bookPattern.lastIndex,numeral.lastIndex);
          if (batch && !((bare || /^[约約]$/.test(word)) && timeLead.test(left)))
            found.push({start,end:bookPattern.lastIndex,book,error:'range'});
        }
        continue;
      }
      const outline=article && !bare && part.a.v===null && /^[0-9]+(?:--|——)/.test(text.slice(pos,pos+10))
        && /(?:^|[\n。])[ \t]*[一二三四五六七八九十0-9]+[、.．][ \t]*$/.test(left);
      const explicitChapter=article && /(?:论到|查考|读|讀|提到|说|說)$/.test(left) && /[章篇]$/.test(text.slice(pos,part.end));
      if (!bare && common.test(word) && !outline && !explicitChapter && (
          part.a.v === null && !single && !(prompted && /[章篇]$/.test(text.slice(pos,part.end))) ||
          text.slice(pos,part.a.pos).trimStart().startsWith('第') && /^(?:但|可|来|來|书|書|该|該|提前)$/.test(word) ||
          timeTail.test(text.slice(part.end,part.end+16)))) {
        // In a Q&A “但第4章” can still point to chapter 4 of the home
        // book. Do not interpret the conjunction as Daniel.
        bookPattern.lastIndex = study && home != null && text.slice(pos,part.a.pos).trimStart().startsWith('第')
          ? pos : part.end;
        continue;
      }
      if (bare || /^[约約]$/.test(word)) {
        if (timeLead.test(left) || (!bare && /[大预預相签簽合]$/.test(left) && !/[结結]合$/.test(left)) ||
            (bare && /[问問題题答例]\s*$/.test(left) && countWord.test(text.charAt(part.end))) ||
            timeTail.test(text.slice(part.end,part.end+16)) ||
            (bare && !(study && home != null) && (/^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(text.slice(start,part.end)) && /(?:于|於|约|約|到|至|从|從|提醒|安排)\s*$/.test(left)))) {
          bookPattern.lastIndex=part.end;
          continue;
        }
      }
      // “约 3 人”、“提前 2 天” and “但一切” are not scripture addresses.
      if (!localNumber && !relativeWord && !part.a.explicit && !part.b.explicit) {
        const tail = text.slice(part.end,part.end + 12).trimStart().charAt(0);
        if (!outline && word.length === 1 && !'诗詩创創'.includes(word) && !single && part.a === part.b) continue;
        if (/[\u3400-\u9fff]/.test(tail) || /[零〇一二三四五六七八九十百两兩]/.test(text.charAt(part.end-1))) continue;
      }
      const parts = [part];
      // Split only between adjacent list items. A range remains atomic even
      // when its endpoints are in different chapters. Retain the original
      // offsets, including spaces, on both sides of each separator.
      let splits;
      while (true) {
        const afterInline = splitChapters && inlineEnds?.get(part.end);
        separator.lastIndex = afterInline || part.end;
        const sep = separator.exec(text);
        if (!sep) break;
        const semicolon = /[;；]/.test(sep[1]);
        if (semicolon) {
          continuation.lastIndex = part.end;
          if (!continuation.test(text)) break;
        }
        const cursor = {lastIndex:separator.lastIndex};
        const next = range(text, separator.lastIndex, book, semicolon ? (single ? 1 : null) : part.b.v === null ? null : part.b.ch, cursor);
        // Never place existing Markdown or a copied quotation inside a link.
        if (afterInline && (!next || next.a.ch === part.b.ch)) break;
        if (!next) {
          // In bulk import a bad endpoint anywhere rejects the entire
          // original group; never manufacture a shorter valid card.
          numeral.lastIndex = separator.lastIndex;
          if ((batch || sep[1] === '、') && numeral.test(text) &&
              !/^[人个個类項项组天年月]/.test(text.slice(numeral.lastIndex,numeral.lastIndex+1))) {
            parts.length = 0;
            bookPattern.lastIndex = Math.max(cursor.lastIndex,numeral.lastIndex);
            if (batch) found.push({start,end:bookPattern.lastIndex,book,error:'range'});
          }
          break;
        }
        if (!next.a.explicit) {
          const tail = text.charAt(next.end);
          if ((next.a===next.b && /[\u3400-\u9fff]/.test(tail)) ||
              measure.test(tail) || countWord.test(tail)) break;
        }
        if (splitChapters && next.a.ch !== part.b.ch) {
          afterSeparator.lastIndex = separator.lastIndex;
          afterSeparator.exec(text);
          (splits ??= []).push({index:parts.length, start:afterSeparator.lastIndex});
        }
        parts.push(next);
        part = next;
      }
      if(!parts.length)continue;
      if (home == null && parts.some(p=>p.namedEnd)) context.book=book;
      if (article && (!bare || carried)) {
        if (match[1]) context.namedChapter=parts[0].a.ch;
        const numbered=/(?:^|[\n。：:？！?])[ \t]*[一二三四五六七八九十0-9]+[、.．）)][、 \t]*$/.test(left);
        const instruction=/(?:查考|研读|研讀|一起读|一起讀|分析|根据|根據|请读|請讀|看|比如|例如)\s*$/.test(left);
        const explanation=/--\s*$/.test(left) || /^[节節]$/.test(text[part.end-1]) && /^[讲講说說]/.test(text[part.end]);
        const lesson=numbered || instruction || explanation || /^(?:的(?:结构|結構|段落|主题|主題|事件|聚集)|[.．]\s+\d+[:：])/.test(text.slice(part.end,part.end+14))
          || /^(?:--|——)/.test(text.slice(part.end,part.end+2));
        const aside=/^[）)】]$/.test(text[part.end]) || (!explanation && /[(（【][^）)】]*$/.test(left)) || /(?:参|參|参见|參見|对照|對照|平行经文[“「]?)\s*$/.test(left);
        const lead=/(?:^|[：:。！？\n])\s*$/.test(left);
        const section=lead && (parts[0].a!==parts[0].b || /^\s*\.\s+/.test(text.slice(part.end,part.end+10)));
        if (!aside && (carried || lesson || lead || explicitChapter || topic?.book===book)) {
          // Retain recently named chapters in this outline, never arbitrary
          // books or an unbounded chain of abbreviations.
          const chapters=new Set();
          if (topic?.book===book && offset+start-topic.at<=220) {
            for(const ch of topic.chapters) chapters.add(ch);
          }
          for(const {a,b} of parts)for(let n=a.ch;n<=b.ch;n++)chapters.add(n);
          const ongoing=topic?.book===book && topic.lesson && offset+start-topic.at<=220;
          context.topic={book,chapters,lesson:lesson||section||ongoing,repeated:!!ongoing,at:offset+part.end};
        }
      }
      // Validate the entire list before emitting even its first button.
      const emit = (start, items) => {
        const title = names[book] + ' ' + items.map(label).join('，') +
                      (items.every(r => r.a.v === null) ? (book === 18 ? '篇' : '章') : '');
        const ref = {start, end:items.at(-1).end, book, title, parts:items};
        if (splits) ref.groupParts = parts;
        found.push(ref);
      };
      if (!splits) emit(start,parts);
      else {
        let first = 0;
        for (const split of splits) {
          emit(start,parts.slice(first,split.index));
          start = split.start;
          first = split.index;
        }
        emit(start,parts.slice(first));
      }
      bookPattern.lastIndex = part.end;
      if (batch) continue;
      continuation.lastIndex = part.end;
      if (continuation.test(text)) {
        bookPattern.lastIndex = continuation.lastIndex;
        follow = {book,start:continuation.lastIndex};
      }
    }
    return found;
  }
  return findReferences;
}
export default createReferenceCore();
