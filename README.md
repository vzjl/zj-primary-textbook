# 拾阶小学 · 二年级上册互动教材（语文 + 数学）

**会讲解、能动手、纯离线的浙江小学二年级上册互动教材**，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath)（拾阶数学）的互动教材形态制作。

- 在线网页版（iPhone / iPad 添加到主屏幕后离线可用）：<https://vzjl.github.io/zj-primary-textbook/>
- 离线单文件 HTML：见 [`delivery/`](delivery/)，电脑上双击即可打开，无需联网、无需安装。

## 内容

| 学科 | 课时 | 范围 |
|---|---|---|
| 数学（人教版二年级上册） | 26 节 | 长度单位、100 以内的加法和减法、角的初步认识、表内乘法、观察物体、认识时间、数学广角——搭配 |
| 语文（人教版二年级上册） | 35 节 | 识字、课文、语文园地；识字写字、朗读理解、词句运用 |

每课三步：**讲解**（怎么想、为什么）→ **动手**（亲手操作、观察变化）→ **检测**（选择 + 即时解析）。学习进度存在本机浏览器，不上传，可在首页「进度与备份」导出 / 导入 JSON。

## iPhone 使用

1. 用 **Safari** 打开 <https://vzjl.github.io/zj-primary-textbook/>；
2. 点「分享」→「添加到主屏幕」；
3. 从桌面图标打开（第一次保持联网），等页面底部显示「课程已缓存，可断网学习。」；
4. 之后飞行模式也能正常学习。

详细步骤见 [guides/offline-pages.md](guides/offline-pages.md)。

## 工程结构

```
primary/          教材应用源码（React + TypeScript + Vite）
  src/content/    数学 26 节、语文 35 节 JSON 内容
  src/Hands.tsx   8 种「动手」互动组件（全为点击 / 输入，无拖拽）
  src/pwaStatus.ts 网页版离线缓存状态条
  offline.mjs     生成单文件离线 HTML → delivery/
  pwa.mjs         生成网页版（PWA）→ web/
  prepare-site.mjs 整理发布目录 → site/
  validate-content.mjs 内容规范校验
delivery/         单文件离线 HTML（语文 / 数学 / 合订）
web/              网页版构建产物
site/             GitHub Pages 发布目录
guides/offline-pages.md  iPhone 离线使用说明
```

### 构建与校验

```bash
cd primary
node validate-content.mjs     # 内容规范校验
npx tsc --noEmit              # 类型检查
node offline.mjs              # 重新生成 delivery/ 三个离线 HTML
node pwa.mjs                  # 重新生成 web/ 网页版
node prepare-site.mjs         # 整理 site/ 发布目录
node test-progress.mjs        # 进度导出/导入逻辑测试
node test-sw.mjs              # Service Worker 缓存逻辑测试
```

## 说明

- 本教材为学习用途的非商业改编，教材内容版权归人民教育出版社所有；如权利人提出异议将及时下架。
- 互动设计、内容结构与「用 AI 复刻一本新教材」的方法论来自 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath)（MIT License，见 `LICENSE`）。
- 目录中 `reference/`、`creator/`、`curriculum/`、`research/`、`skills/` 等为参考项目留下的原始资料，不参与本教材运行。
