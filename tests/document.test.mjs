import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import markdownit from '../assets/markdown-it.min.mjs';
import {parseDocument, copyMarkdown, richClipboardHtml, characters, INPUT_LIMIT, COPY_LIMIT} from '../document.mjs';

const bible = JSON.parse(readFileSync(new URL('../assets/cuv.json', import.meta.url)));
function expand(source) {
  const {html,records} = parseDocument(source,bible);
  const {error,text} = copyMarkdown(source,records);
  assert(!error, error);
  return {html,text,records};
}

test('相同经文在代码、链接、图片、引用标签中不插入，不改变 Markdown 原文',()=>{
  const source = [
    '# **约3:16**', '',
    '> `约3:16`，约3:16，*约3:16*',
    '> 另读 [约3:16](https://example.org/约3:16 "约3:16") 以及 [约3:16][a]。', '',
    '- ![约3:16](https://example.org/image.png) ***约3:16***','',
    '```md','约3:16','```','','    约3:16','','[a]: https://example.org',
  ].join('\n');
  const {text,html,records} = expand(source);
  assert.equal(records.length,4);
  assert.equal(html.match(/class="inline-verse"/g).length,4);
  assert(text.startsWith('# **约3:16**〔`¹⁶'));
  assert(text.includes('***约3:16***〔`¹⁶'));
  assert(text.includes('`约3:16`，约3:16〔`¹⁶'));
  assert.equal(text.replace(/〔`¹⁶[^`]+`〕/g,''),source);
  assert.equal(copyMarkdown(source,parseDocument(source).records).text,source);
  assert.equal(expand(text).text,text);
});

test('标准行内代码紧挨汉字、标点、强调或其他代码时仍保持独立',()=>{
  const common = markdownit('commonmark');
  for (const source of ['参约3:16记载','**约3:16**，再读','*约3:16*。','约3:16','**阅读约3:16之后**','约3:16-18','约3:16`原代码`','徒8:37','创1:1-30']) {
    const {text,records} = expand(source);
    const output = common.render(text);
    assert.equal(records.length,1,source);
    assert(output.includes('〔<code>'+records[0].extra.slice(1,-1)+'</code>〕'),output);
    if (source.includes('原代码')) assert(output.includes('〕<code>原代码</code>'));
    assert(!output.includes('**'),output);
    assert.equal(expand(text).text,text);
  }
});

test('旧版粗体及纯文本经文粘贴回来时不重复插入，不改用户标记',()=>{
  for (const source of ['创1:1〔**¹ 起初，　神创造天地。**〕','创1:1〔¹ 起初，　神创造天地。〕']) {
    assert.equal(expand(source).text,source);
  }
});

test('内置经文可直接放入行内代码和表格，不含反引号及竖线',()=>{
  assert.doesNotMatch(JSON.stringify(bible),/[`|]/);
  assert.equal(expand('创世记 1:1').text,'创世记 1:1〔`¹ 起初，　神创造天地。`〕');
});

test('富文本与 Markdown 对齐：只给经文上色，保留原来的标题、列表、代码和表格',()=>{
  const {text,records} = expand('# 标题\n\n- **创1:1-30** 和 `约3:16`\n\n> 诗23:1\n\n甲 | 乙\n---|---\n徒8:37 | [链接](https://example.org)');
  const html = richClipboardHtml(text);
  assert.equal(records.length,3);
  assert.equal(html.match(/background-color:/g).length,3);
  for (const record of records) assert(html.includes('>'+record.extra.slice(1,-1)+'</span>'));
  assert(html.includes('<strong>创1:1-30</strong>〔<code'));
  for (const tag of ['<h1>标题</h1>', '<li>', '<blockquote>', '<table>', '<code>约3:16</code>', '<a href="https://example.org">链接</a>']) assert(html.includes(tag),tag);
  assert.doesNotMatch(html,/<button|`|\*\*|class="ref"/);
});

test('剪贴板 HTML 不含网页控件、外部图片、脚本或不安全的链接',()=>{
  const html = richClipboardHtml('<script>alert(1)</script>\n\n![图](https://example.org/pixel) [坏](javascript:alert) 〔`¹ <img src=x onerror=alert(1)>`〕');
  assert.doesNotMatch(html,/<img|<script|<a\b|<button|example.org/);
  assert(html.includes('&lt;img'));
  assert(html.includes('〔图片：图〕'));
});

test('表格中的转义竖线、同名重复单元格与嵌套列表对齐',()=>{
  const source = '经文 | 经文\n:---:|---\n甲\\|乙 诗23:1 | 诗23:1\n\n1. 罗8:28\n   - 提前 2:1–2\n';
  const {text,records,html} = expand(source);
  assert.equal(records.length,4);
  assert.equal(text.replace(/〔[^〕]+〕/g,''),source);
  assert(text.includes('甲\\|乙 诗23:1〔'));
  assert(text.includes('〕 | 诗23:1〔'));
  const rendered = markdownit().render(text);
  assert.equal(rendered.match(/<code>/g).length,4);
  assert.equal(rendered.match(/<td\b/g).length,2);
  assert(html.includes('align-center'));
});

test('单处十节、跨章、合节、脚注和省略号',()=>{
  assert.doesNotMatch(expand('创1:1-10').text,/……/);
  const long = expand('创世纪 1:1 到 30:1').text;
  assert.match(long,/¹⁰.*……`〕$/);
  assert(!long.includes('¹¹'));
  assert.match(expand('创1:31-2:1').text,/¹:³¹.+²:¹/);
  assert.match(expand('创24:30').text,/²⁹–³⁰/);
  assert.match(expand('徒8:37').text,/有古卷加/);
  assert.equal(expand('> 创1:1-20，另见启22:1-15').text.match(/……`〕/g).length,2);
});

test('10 万输入和 20 万输出计入空白，按 Unicode 码点计数，超限不输出残篇',()=>{
  assert.equal(characters('字 😃\n'),4);
  assert.equal(characters('🌳'.repeat(INPUT_LIMIT)),100000);
  const source = '字'.repeat(INPUT_LIMIT);
  const extra = '〔' + '🌳'.repeat(COPY_LIMIT-INPUT_LIMIT-4) + '〕';
  assert.equal(copyMarkdown(source,[{at:1,extra}]).count,200000);
  assert.deepEqual(copyMarkdown(source,[{at:1,extra:extra.replace('〕',' 〕')}]),{error:'length'});
  const many = '创1:1-12\n\n'.repeat(1000);
  const {records} = parseDocument(many,bible);
  assert.equal(records.length,1000);
  assert.deepEqual(copyMarkdown(many,records),{error:'length'});
  assert.deepEqual(copyMarkdown('约3:16',[{at:-1,extra:'内容'}]),{error:'position'});
});

test('经文与标记中的 HTML 均不可执行',()=>{
  const source = '<img src=x onerror=alert(1)> **约3:16**';
  const {html} = expand(source);
  assert(!html.includes('<img'));
  assert(html.includes('&lt;img'));
});
