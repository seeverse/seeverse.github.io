import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findReferences, verseRows, names, previewPassage, clipboardQuote} from '../references.mjs';
import lengths from '../assets/lengths.mjs';

const bible = JSON.parse(readFileSync(new URL('../assets/cuv.json', import.meta.url)));
function ref(raw) {
  const matches = findReferences(raw);
  assert.equal(matches.length, 1, raw);
  assert.equal(raw.slice(matches[0].start,matches[0].end), raw);
  return matches[0];
}
function rows(raw) { return Array.from(verseRows(bible,ref(raw))); }
function preview(raw) { return previewPassage(bible,ref(raw)); }
function copy(raw) { return clipboardQuote(ref(raw).book,preview(raw).rows); }

test('长引用按节号限制，十节恰好全显，超长只访问开头，合节不截断', () => {
  const long = ref('创世纪 1:1 到 30:1');
  const shortSource = [[bible[0][0]]];
  const display = previewPassage(shortSource,long);
  assert.equal(display.truncated,true);
  assert.equal(display.count,10);
  assert.deepEqual(display.rows.map(r=>r.text),bible[0][0].slice(0,10));
  assert.equal(preview('创1:1–10').truncated,false);
  assert.equal(preview('创1:1–11').truncated,true);
  assert.equal(preview('诗篇119篇').count,10);
  assert.deepEqual(preview('创1:30-2:12').rows.at(-1).number, '8');
  assert.equal(preview('创24:20-32').count,9);
  assert.equal(preview('创24:20-32').rows.at(-1).number,'28');
  assert.equal(preview('创24:21-31').rows.at(-1).number,'29–30');
  assert.equal(preview('创1:1-5，3-9，10').truncated,false);
});

test('复制采用纸质圣经的出处排版，只引用预览覆盖的节号', () => {
  const gen = bible[0][0];
  assert.equal(copy('创1:1'),gen[0]+'\n( 创世记 1:1 和合本 )');
  assert.equal(copy('创1:1-30:1'),gen.slice(0,10).join('')+'\n( 创世记 1:1-10 和合本 )');
  assert.equal(copy('创1:1、3-4'),gen[0]+'...'+gen[2]+gen[3]+'\n( 创世记 1:1,3-4 和合本 )');
  assert.equal(copy('创1:30-2:1'),gen[29]+gen[30]+'\n( 创世记 1:30-31 和合本 )\n\n'+
    bible[0][1][0]+'\n( 创世记 2:1 和合本 )');
  assert.equal(copy('创24:30'),bible[0][23][28]+'\n( 创世记 24:29-30 和合本 )');
  assert.match(copy('徒8:37'),/^（有古卷加：.+）\n\( 使徒行传 8:37 和合本 \)$/);
});

test('66 卷、1189 章逐一核对，每个节号能指回正确的原始经文单元', () => {
  assert.equal(names.length,66);
  assert.equal(lengths.flat().length,1189);
  assert.deepEqual(bible.map(book => book.map(ch => ch.length)), lengths);
  let notes=0, units=0, bridges=0;
  bible.forEach((book,id) => book.forEach((chapter,c) => {
    let previous;
    chapter.forEach((v,index) => {
      const raw = names[id] + ' ' + (c+1) + ':' + (index+1);
      const r = ref(raw);
      assert.equal(r.book, id, raw);
      const out = Array.from(verseRows(bible, r));
      assert.equal(out.length,1);
      assert.equal(out[0].ch,c+1);
      if (v === null) {
        assert.deepEqual(out[0],previous);
        bridges++;
      } else {
        assert.equal(out[0].text,v.note ?? v);
        assert(out[0].text.trim().length);
        if (v.note) notes++;
        else units++;
      }
      previous = out[0];
    });
    assert.equal(findReferences(names[id]+' '+(c+1)+':'+(chapter.length+1)).length,0);
  }));
  assert.deepEqual({units,notes,bridges},{units:31021,notes:11,bridges:71});
});

test('不同地址写法与范围', () => {
  for (const [s,title] of [
    ['创1:1','创世记 1:1'],['約翰福音 ３：１６','约翰福音 3:16'],
    ['约翰福音第三章第十六节至第十八节','约翰福音 3:16–18'],
    ['诗篇第二十三篇','诗篇 23篇'],['诗一一九篇105节','诗篇 119:105'],
    ['约三16','约翰福音 3:16'],['约三1:4','约翰三书 1:4'],
    ['罗八28','罗马书 8:28'],['《彼得前书》5章7节','彼得前书 5:7'],
    ['约壹 4:8','约翰一书 4:8'],['林前13：4—7','哥林多前书 13:4–7'],
    ['犹 3–4','犹大书 1:3–4'],['1 John 1:9','约翰一书 1:9'],
    ['提前 2:1～2','提摩太前书 2:1–2'],['约3:36-4:2','约翰福音 3:36–4:2']
  ]) assert.equal(ref(s).title,title,s);
  assert.match(rows('约3:16')[0].text,/神爱世人/);
  assert.match(rows('诗23:1')[0].text,/耶和华是我的牧者/);
  assert.match(rows('启22:21')[0].text,/恩惠/);
  assert.equal(rows('诗 23').length,6);
  assert.equal(rows('创1–2章').length,56);
  assert.deepEqual(rows('约3:16–17、20；4:1–2').map(v => v.number),['16','17','20','1','2']);
  assert.deepEqual(rows('约3:36-4:2').map(v => v.ch),[3,4,4]);
  assert.deepEqual(findReferences('参（太 5:3；路6:20，约 10:11）。').map(r => r.book),[39,41,42]);
});

test('仅按源数据明示的合节、脚注展示，不错位、不重复', () => {
  assert.equal(rows('创24:29-30').length,1);
  assert.equal(rows('创24:30')[0].number,'29–30');
  assert.equal(rows('诗8:7')[0].number,'6–8');
  assert.equal(rows('徒8:37')[0].note,true);
  assert.match(rows('徒8:37')[0].text,/腓利说/);
  assert.equal(rows('徒8:38')[0].note,false);
});

test('不截取越界、倒序、普通数字与英文单词中的片段', () => {
  for (const s of ['约3:0','创0:1','罗8:100','约3:16-15','约3:16–4:90','约3:16–2:1',
    '约3:160','诗篇151:1','约有三十人','提前 2 天','大约 5 人','但一切都好','notJohn 1:1'])
    assert.deepEqual(findReferences(s),[],s);
});
