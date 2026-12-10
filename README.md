# folio-gl v4 — Afterlight

一个基于 Nuxt 4 + Three.js + GSAP 的 WebGL 作品集网站，可以直接部署到 Vercel。
页面结构由 HTML 负责（利于 SEO 和无障碍），所有图片和动效都画在一张全屏 WebGL 画布上。

## 设计理念：Afterlight（余光）

> 一间黑屋子，作品是唯一的光源，界面只轻声说话。

- **纯黑底 `#000`**，暖白文字，正文、标签、标题之外几乎没有装饰。
- **一套流体字号**：`1rem` 在 1440px 宽的屏幕上等于 10px，手机上以 390px 为基准。字号、间距、圆角都跟着窗口等比缩放，构图在任何屏幕上都保持同样的比例。每级字号都设了像素下限，再小的屏幕也看得清。
- **字号只有 7 级**：标签 10、正文 14、卡片标题 18、正文大字 20、引言 28、列表大字 56、展示标题 96（单位为设计像素）。
- **作品图**：统一的暗色影棚静物系列。每个项目一种材质、一种主色（琥珀玻璃、蓝光石盘、祖母绿丝绸、木与光、潮水、陶土、黄铜、水晶）。项目的主色会从背后轻轻照亮页面。
- **动效参数**参考了 jesperlandberg.com 经过人工调校的手感：每帧追 10% 的平滑滚动、滚轮 ×1.25、单格滚轮翻倍后分几帧送入、拖拽 ×1.5、快速松手时 ×12 惯性、转场 0.7s / 1.25s。

## 功能

| 页面 / 功能 | 说明 |
|---|---|
| 开场 | 预加载首屏图片，计数 000→100 后淡出；三重兜底，最晚 4.5 秒一定进入页面 |
| 首页 | 横向卡片轨道：滚轮、拖拽、惯性、键盘。卡片随速度弯曲并做轻微 RGB 分离，靠近边缘时向深处倾斜，框内有视差；悬停时卡片微微前移、图片缓慢流动，其他卡片变暗；卡片边缘有一圈细光 |
| 背景光 | 屏幕正中那张作品的颜色从卡片后面照亮背景，滚动时平滑切换 |
| 光标 | 系统光标始终保留；在作品上方时出现 View / Open / Next 圆片 |
| 光标轨迹 | 鼠标划过时画面像布面下有个球滚过，强度克制 |
| 转场 | 普通导航走"黑洞"转场；点击卡片时，卡片直接飞成详情页头图。每一步都有超时兜底，不会停在黑屏 |
| `/work` | 大字号作品列表；悬停时图片跟着光标走，并随移动速度做 3D 倾斜 |
| 项目详情 | 头图、简介、项目信息、三段正文、全宽和竖图两种图集版式、"下一个项目"入口（点击后同样飞入） |
| About | 宣言、工作室静物图、简介、档期、服务 / 客户 / 获奖 |
| 降级 | 触屏设备、没有 WebGL2 或软件渲染时，退回普通 HTML 加原生滚动；系统开了"减少动态效果"时关闭弯曲、轨迹和流动 |
| SEO | 服务端渲染、meta / OG、canonical、JSON-LD、`/sitemap.xml`、`/robots.txt`、`/llms.txt`；任意页面加 `.md` 返回 Markdown 版本 |

## 目录结构

```
app/
├── gl/                       WebGL 层（纯 TypeScript，不依赖 Vue）
│   ├── config.ts             ★ 所有动效参数都在这里
│   ├── index.ts              每帧顺序：指针 → 滚动 → 页面回调 → 平面 → 背景光 → 轨迹 → 渲染 → 后处理
│   ├── Scroll.ts             自定义滚动（滚轮 / 拖拽 / 键盘 / 焦点）
│   ├── DomPlane.ts           DOM 元素 ↔ WebGL 平面（显现、悬停、飞行、标题投影）
│   ├── Planes.ts             平面注册表 + 卡片飞行交接
│   ├── Backdrop.ts / Trail.ts / Post.ts / Transition.ts
│   └── shaders/              card / post / trail / backdrop 着色器
├── assets/css/main.css       ★ 设计系统（颜色、字号、间距、各页面版式）
├── components/               页头、页脚、首页卡片、WebGL 图片、下一个项目、光标、开场
├── composables/              useGl* / useSite / useProjects
├── pages/                    index（首页）· work（列表）· projects/[slug]（详情）· about
└── plugins/gl.client.ts      只在浏览器里启动 WebGL，挂路由转场
server/
├── data/projects.ts          ★ 项目内容（标题、文案、颜色、图片）
├── utils/                    内容读取（可选 DatoCMS）、Markdown、URL
└── routes/ · middleware/     sitemap、robots、llms.txt、.md 版本
shared/about.ts               ★ About 页内容
public/images/<slug>/         cover.webp（1800×1232）· 01.webp（1920×1097）· 02.webp（1100×1336）
```

## 换成你自己的内容

1. **名字、邮箱、社交链接**：改 `nuxt.config.ts` 里的 `runtimeConfig.public.site`。
2. **项目**：改 `server/data/projects.ts`。图片放到 `public/images/<slug>/`，尺寸不必完全一样，但要把真实的宽高写进去。
3. **About**：改 `shared/about.ts`。
4. **颜色和字号**：改 `app/assets/css/main.css` 顶部的变量。背景色要和 `app/gl/config.ts` 里的 `colors.bg` 保持一致。

## 可调参数（`app/gl/config.ts`）

| 想调的 | 参数 |
|---|---|
| 滚动的跟手程度 | `scroll.ease`（越大越跟手，0.06–0.16） |
| 滚轮和拖拽速度 | `scroll.wheel`、`scroll.drag`、`scroll.flick` |
| 卡片弯曲和边缘倾斜 | `card.bend`、`card.lean` |
| 悬停效果 | `card.hoverLift`、`card.hoverZoom`、`card.flow`、`card.dim` |
| 卡片边缘细光 | `card.edge`（0 关闭） |
| 光标轨迹 | `trail.warp`、`trail.shade`、`trail.radius` |
| 转场 | `hole.*`（`cover` / `reveal` 是时长） |
| 背景光 | `backdrop.strength` |

## 重新部署（不需要在电脑上装任何东西）

v4 的代码文件和 v3 一一对应，**不需要删除任何文件**，直接覆盖上传即可。（v3 里每个项目的 `03.webp` 在 v4 已经不用了，留在仓库里不影响网站，想清理的话也可以在 GitHub 上删掉。）

1. 解压 `folio-gl.zip`。
2. 打开你在 GitHub 上的仓库页面，点 **Add file → Upload files**。
3. 把解压后 `folio-gl` 文件夹**里面的所有内容**（`app`、`server`、`public`、`shared`、`package.json` 等）一起拖进去。同名文件会被覆盖。
4. 点 **Commit changes**。Vercel 会自动开始重新部署，一两分钟后刷新网址就是新版本。

如果 Vercel 构建失败：打开 Vercel 项目 → **Deployments** → 失败的那一次 → **Building** 日志，把内容复制出来就能定位问题。

## 本地开发（可选）

```bash
npm install
npm run dev   # http://localhost:3000
```

## 可选：DatoCMS

把只读 token 设置为环境变量 `NUXT_DATO_TOKEN`，内容就会改从 DatoCMS 读取，字段说明见 `server/utils/cms.ts`。不设置时使用 `server/data/projects.ts`。
