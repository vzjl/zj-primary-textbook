# 参与贡献（Contributing）

感谢关注「拾阶小学 · 二年级上册互动教材」。本项目以**家庭学习与非商业教学研究**为目的，欢迎通过 Issue 反馈问题、提出建议或贡献内容修订。

## 反馈问题

- 使用 GitHub Issues，说明：设备 / 浏览器、进入路径、预期行为与实际行为，必要时附截图。
- 教材内容纠错请注明：学科、课时 ID（如 `m06` / `c12`）或题号、教材页码与依据。
- 涉及版权或内容下架请求，请直接通过 Issue 说明，我们会优先处理。

## 提交修改

1. Fork 仓库，从 `source` 分支创建功能分支（`feature/xxx` 或 `fix/xxx`）；
2. 修改后运行：
   ```bash
   cd primary
   npm run check
   npm test
   node test-sw.mjs
   ```
3. 如改动了构建产物逻辑，运行 `node offline.mjs --only math`、`node offline.mjs --only chinese`、`node offline.mjs`、`node pwa.mjs` 确认可构建；
4. 提交 Pull Request 到 `source` 分支，说明改动目的、涉及文件与验证结果。

## 内容编写约定

- 课时 / 试卷 / 诊断卷 JSON 字段遵循 `primary/CONTENT_SCHEMA.md`、`primary/PAPER_SCHEMA.md`、`primary/CONTENT_SPEC_AGENT.md`；
- 知识点 ID 必须来自 `design/语文二年级教学大纲.md` / `design/数学二年级教学大纲.md` 的 ID 表；
- 互动题必须为原生按钮 / 输入，不引入拖拽依赖；每题 4 个选项、单选、即时解析；
- 页面适配 iPhone 竖屏与触控（最小 44px 触控目标、输入字号 ≥16px）。

## 授权约定

提交贡献即表示同意：代码部分以 MIT License 发布；教学内容部分按 `CONTENT-NOTICE.md` 的非商业家庭学习用途发布，并确认你有权提交该内容或已注明出处。
