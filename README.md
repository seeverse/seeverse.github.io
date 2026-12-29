# SeeVerse · 文章读经

[在线阅读](https://seeverse.github.io/) · [安卓 1.0.12](https://github.com/seeverse/seeverse.github.io/releases/tag/v1.0.12) · [原入口](https://xxmm1221.github.io/markdown-bible-reader/)

复制文章正文后点「粘贴」，在文章中点绿色出处阅读经文和上下文。网页只在本机保留最近一篇，点「清空」可移除。无需登录，安卓版也支持从浏览器分享。

也可点「读网页」或粘贴 [7Marks 公开文章网址](https://www.7marks.life/article/140)。确认后，网页只向取文服务发送数字文章编号，不发送原始网址、查询参数或剪贴板内容。取消或读取失败时保留原文。其他网站请直接粘贴正文。

- 只写「第 3 节」或「8:4」时，根据文章主经文和上下文推断。轻点小窗左上角带箭头的出处，可以换成推荐出处或自己选卷、章。原文已写章号的，只换卷。未确定的点问号自选。
- 选定的出处只影响本次阅读中的这一处，不改文章原文。行内展开和复制会使用选中的经文。重开文章时会重新识别。
- 原文最多 20 万字，行内展开及复制最多 50 万字。页面在本机解析，网页不会上传文章或剪贴板内容。

## 数据和开源组件

- [markdown-it 15.0.3](https://github.com/markdown-it/markdown-it/tree/15.0.3)：随站附带官方 npm 包的浏览器 ESM 版本与 [MIT 许可](assets/markdown-it.LICENSE)。禁用 HTML。
- [eBible.org 中文新标点和合本（简体，cmn-cu89s）](https://ebible.org/bible/details.php?id=cmn-cu89s)，来源标注为 Public Domain。使用 [VPL](https://ebible.org/Scriptures/cmn-cu89s_vpl.zip) 正文和 [USFM](https://ebible.org/Scriptures/cmn-cu89s_usfm.zip) 节号、合节和编号脚注。66 卷、1,189 章，31,021 个正文单元；70 组合节按原节号展示，11 个仅列在脚注中的节号单独标明。部分诗篇首节含原题注，方括号沿用数据源标记。
- `assets/cuv.json` 按卷、章、节顺序存放。字符串为正文，`null` 仅代表已明确合并到前一节的节号，`{"note":"…"}` 为编号脚注。导入脚本核对固定版本摘要和节号连续性，不按位置猜补。
