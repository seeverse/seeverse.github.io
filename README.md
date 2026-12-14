# 经笺 · Markdown 阅读器

[在线阅读](https://xxmm1221.github.io/markdown-bible-reader/) · 独立的静态网页，无需账号、后端或构建步骤。

粘贴 Markdown 即可替换示例。电脑可在左侧修正原文、右侧预览，或切到专注阅读；手机通过「原文 / 阅读」切换。向后阅读时工具栏收起，往回滚动可唤出，停约 2.5 秒后再次收起；回到文章开头时保留工具栏。

点击绿色经文出处会弹出半透明的简体和合本浮窗，节号随正文连续排版。超长引用最多展示前 10 节，遇到跨过上限的合节不拆开。点击「复制」只复制窗内所示经文，正文不带节号，出处另起一行，如 `( 创世记 1:1-10 和合本 )`。同章跳节用 `...`，跨章分别附出处并空一行。点关闭、浮窗外部或按 Esc 返回。

- 支持标题、强调、引用、列表、表格、代码与网页链接。代码和已有链接内不重复标记经文。内嵌 HTML 不执行，外部图片仅显示文字说明。
- 例：`约 3:16`、`约翰福音第三章第十六节`、`诗篇 23`、`林前 13:4–7`、`约 3:36–4:2`、`罗 8:28，31–32`。支持常见简繁体书名、简称及部分英文写法。书名与章节应在同一段连续文本中，省略书名或可能与日常用语混淆的写法有时无法识别。
- 不提供保存、同步或历史记录。原文只在当前页面内存中处理，刷新后回到示例。仅点击「粘贴」才请求读取剪贴板，浏览器不允许时可直接在原文框粘贴。
- 打开页面时从本站读取固定静态文件（包括整份经文库），站点不上传原文或按点击的章节发请求。手动打开文章中的外部链接会访问目标网站。

## 数据和开源组件

- [markdown-it 15.0.3](https://github.com/markdown-it/markdown-it/tree/15.0.3)：随站附带官方 npm 包的浏览器 ESM 版本与 [MIT 许可](assets/markdown-it.LICENSE)。禁用 HTML。
- [eBible.org 中文新标点和合本（简体，cmn-cu89s）](https://ebible.org/bible/details.php?id=cmn-cu89s)，来源标注为 Public Domain。使用 [VPL](https://ebible.org/Scriptures/cmn-cu89s_vpl.zip) 正文和 [USFM](https://ebible.org/Scriptures/cmn-cu89s_usfm.zip) 节号、合节和编号脚注。66 卷、1,189 章，31,021 个正文单元；70 组合节按原节号展示，11 个仅列在脚注中的节号单独标明。部分诗篇首节含原题注，方括号沿用数据源标记。
- `assets/cuv.json` 按卷、章、节顺序存放。字符串为正文，`null` 仅代表已明确合并到前一节的节号，`{"note":"…"}` 为编号脚注。导入脚本核对固定版本摘要和节号连续性，不按位置猜补。

## 本地预览与检查

直接用 HTTP 服务托管此目录，例如 `python -B -m http.server 8080 --bind 127.0.0.1`，打开 `http://127.0.0.1:8080/`。GitHub Pages 发布源为 `main` 分支根目录。

```sh
node --test tests/references.test.mjs
# 需预装 Playwright 和 Chromium；可指定 PLAYWRIGHT_MODULE、BROWSER_EXE
node tests/browser.cjs
# 仅在重建经文静态文件时需要上游压缩包
python -B tools/import_cuv.py cmn-cu89s_vpl.zip cmn-cu89s_usfm.zip
```
