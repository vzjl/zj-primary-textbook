# 第三方开源组件与版权署名说明（Third-Party Notices）

本项目为**免费、非商业**的二年级上册语文 / 数学互动教材。项目构建过程中引用了以下开源项目与组件，在此保留其许可与署名。本文件与 [`LICENSE`](LICENSE)、[`CONTENT-NOTICE.md`](CONTENT-NOTICE.md) 共同构成完整授权说明。

## 1. 互动教材框架与设计参考

### ShiJieMath（拾阶数学）

- 来源：<https://github.com/nanfeng081/ShiJieMath>
- 许可：**MIT License**（见本仓库 [`LICENSE`](LICENSE) 中的 ShiJieMath Contributors 版权行）
- 使用方式：本项目的工程骨架、PWA 离线方案、单文件离线 HTML 构建方式、`public/icons/` 图标与 `public/fonts/` 字体等来自该参考项目；课时内容、诊断系统、数学实验室、语文练习角等为本项目独立编写。
- 参考项目中 `creator/`、`curriculum/`、`research/`、`skills/`、`reference/` 等原始资料不参与本教材运行；其中涉及的第三方内容见其原项目声明。

### shiyi-learn（语文学习 PWA）

- 许可：GPL-3.0（仅参考，未复制源码）
- 使用方式：仅参考其「朗读 / 背诵 / 田字格写字 / 扩句」的练习形式与界面组织思路；相关组件、交互与文本均为本项目自行编写，未复制其源代码。

### qi-math-learning（数学学习工具）

- 许可：仓库未声明开源许可（仅参考，未复制源码）
- 使用方式：仅参考其「失败阶段记录、连对出本、错字间隔复习」等产品设计思路；未复制其代码、题目或数据。

## 2. 核心前端开源库

| 组件 | 用途 | 许可 |
|---|---|---|
| React / React DOM | 界面渲染 | MIT |
| Vite | 构建与打包 | MIT |
| TypeScript | 类型系统 | Apache-2.0 |
| vite-plugin-pwa / Workbox | 参考项目 PWA 构建（本教材为手写 Service Worker） | MIT |
| qrcode | 局域网二维码页（`serve-web.mjs`） | MIT |
| Playwright | 参考项目的端到端测试工具（本教材未纳入自动化） | Apache-2.0 |
| KaTeX 字体（woff2） | 参考项目遗留资源，当前教材未引用 | MIT |

依赖的具体版本与许可证以 `package-lock.json` 及各包内的 `LICENSE` 为准。

## 3. 图标与字体

- `public/icons/{apple-touch-icon.png,icon-192.png,icon-512.png}` 沿用参考项目图标资源；如涉及版权或肖像异议，请通过 GitHub Issue 联系，我们会第一时间替换。
- 当前教材页面使用系统字体（PingFang SC / Microsoft YaHei / 楷体等），未额外嵌入商业字体。

## 4. 教学内容与配图声明

- 本项目不包含任何出版社教材原件扫描件或商业教辅 PDF；语文、数学课时内容、诊断卷、知识地图与六周手册为人教版二年级上册教材的互动化改编，版权归人民教育出版社所有，仅用于非商业家庭学习与教学研究，详见 [`CONTENT-NOTICE.md`](CONTENT-NOTICE.md)。
- 界面中的伴学角色与图标仅用于免费非商用学习展示，如涉及任何版权或肖像异议，请通过 GitHub Issue 联系，我们将及时配合替换或下架。
