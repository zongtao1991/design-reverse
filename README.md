# design-reverse

网页设计语义化逆向工程引擎 — 输入 URL，自动提取设计系统规律，输出 AI 可直接消费的 `DESIGN.md`。

## 功能

- 配色系统：颜色聚类（Delta E）、语义角色推断、WCAG 对比度矩阵
- 字体系统：字体栈、字号层级、Type Scale 推断、字重分布
- 间距系统：Base Unit 推断、Spacing Scale 构建
- 组件模式：Button / Card / Input / Nav 自动识别 + 变体提取
- 布局分析：Flex/Grid 统计、容器宽度、Grid 模式
- 装饰系统：Border Radius / Box Shadow 频率分析
- CSS 变量：自动分类提取（颜色/间距/字体/其他）
- AI 消费指南：YAML 格式快速参考块

## 安装

```bash
cd design-reverse
npm install
```

## 使用

```bash
# 基本用法
node index.js https://example.com

# 指定输出路径
node index.js https://example.com -o ./output/DESIGN.md

# 自定义视口
node index.js https://example.com --viewport 1920x1080

# 页面加载后额外等待（SPA 场景）
node index.js https://example.com --wait 3000

# 调试模式（显示浏览器）
node index.js https://example.com --no-headless
```

## 输出格式

生成的 `DESIGN.md` 包含以下章节：

| 章节 | 内容 |
|------|------|
| Color System | 色板 + 语义角色 + 对比度矩阵 |
| Typography | 字体栈 + Type Scale + 字号层级 + 字重 |
| Spacing System | Base Unit + Scale + 分布直方图 |
| Component Patterns | 组件共性样式 + 变体 |
| Layout | Flex/Grid 统计 + 容器宽度 |
| Decorations | 圆角 + 阴影 |
| CSS Custom Properties | 按类别分组的 CSS 变量 |
| AI Consumption Guide | YAML 快速参考 |

## 依赖

- `puppeteer` — 无头浏览器抓取渲染后样式
- `commander` — CLI 参数解析

## 限制

- 仅分析首屏 + 已渲染元素，不追踪路由
- 跨域样式表的 CSS 变量无法提取
- 颜色聚类使用 CIE76 Delta E（非 CIEDE2000，精度略低但够用）
- 组件识别基于启发式规则，复杂组件库可能遗漏

## 可修改项

| 参数 | 位置 | 说明 |
|------|------|------|
| 颜色聚类阈值 | `src/analyze.js` → `clusterColors()` 第二参数 | 默认 8，越大合并越激进 |
| Base Unit 候选 | `src/analyze.js` → `inferBaseUnit()` → `candidates` | 默认 [4,8,6,5,10,12] |
| 组件识别规则 | `src/analyze.js` → `isButton()` / `isCard()` | 可扩展匹配逻辑 |
| 输出模板 | `src/generate.js` | 可自定义 DESIGN.md 结构 |
