# folio-gl v3 — Light Studies

一个用 Nuxt 4 + Three.js + GSAP 做的"DOM 镜像 WebGL"作品集网站。HTML 负责排版、点击和 SEO，图片和动效都画在一张全屏 WebGL 画布上。

v3 是一次重构：**功能少一点，但每个都要稳**。v2 的问题出在一次堆了太多效果，这一版删掉了所有没法保证稳定的部分。

---

## 设计理念：Light Studies（光的研究）

- **黑屋子，一盏灯**。底色 `#070707`，文字是暖白 `#f2f1ec`。全站只有一个强调色余烬橙 `#ff5a1f`，只用在名字前的小圆点、当前导航和可预约状态这几处。
- **颜色只来自作品**。8 个项目的封面是同一套"光的研究"：黑底上一道细光，可能是地平线、日食光环、光线或轨道。每个项目只有一个色相，构图统一。首页背景会被正中间那张卡片的颜色轻轻照亮，滚动时颜色跟着平滑过渡。
- **四级字号，不多不少**：
  | 名称 | 大小 | 用途 |
  |---|---|---|
  | `label` | 11px 大写 | 导航、标签、元信息 |
  | `body` | 14px | 正文 |
  | `lead` | 18–24px | 引言、邮箱 |
  | `display` | 44–136px | 页面标题、作品列表 |
- **界面让位于图片**。首页只有页头（名字加 3 个导航）、居中的卡片轨道，和底部一行小字（提示、进度、序号）。卡片标题在卡片内左下角，卡片向深处倾斜时，标题按同样的透视跟着走。
- **只用一条动效曲线**：`cubic-bezier(0.16, 1, 0.3, 1)`，也就是 GSAP 的 `expo.out`。

## 功能清单

| 功能 | 说明 | 兜底 |
|---|---|---|
| 开场加载 | 预加载首屏图片，计数 000→100 后淡出 | 组件内最多等 4 秒；CSS 动画 4.5 秒强制隐藏；`<head>` 内联脚本 4.5 秒强制显示内容；WebGL 5 秒强制开始显现 |
| 首页卡片轨道 | 支持滚轮、拖拽、惯性、键盘（方向键、PageUp/PageDown、Home/End、空格）和 Tab 焦点跟随 | 拖拽结束时的那次点击会被吞掉，不会误打开项目 |
| 卡片着色器 | 速度弯曲、轻微 RGB 分离、边缘向深处倾斜、框内视差；悬停时放大、内部轻微流动，其他卡片变暗 | 开启"减少动态效果"时关闭弯曲、分离和流动 |
| 背景光 | 正中卡片的颜色从卡片后面透出来 | 一张不透明的全屏底板，用 dither 防止色带 |
| 光标轨迹 | 鼠标划过时画面像布料一样轻微起伏，强度克制 | 触屏、减少动态效果、不支持半精度浮点的显卡上关闭 |
| 黑洞转场 | 普通导航时，黑洞从光标处打开，换页后收拢 | 每一步都有超时；导航失败或取消时立即恢复页面 |
| 卡片飞成头图 | 点击首页卡片或"下一个项目"，图片直接飞成详情页头图 | 导航失败时卡片放回原处；3 秒内没被接管就淡出；浏览器前进后退走黑洞转场 |
| 滚动位置恢复 | 浏览器后退和前进时回到离开时的位置 | 只在 popstate 之后的 3 秒内生效 |
| `/work` 列表 | 大字列表，悬停的行之外全部变暗；一张图片跟着光标，按速度轻微倾斜 | 纯 DOM 加 CSS 实现，不依赖 WebGL；触屏不显示 |
| 项目详情 | 标题、信息、引言、三段正文、两种图集版式（全宽、错位双列）、下一个项目 | 不存在的 slug 会返回 404 页 |
| About | 宣言、肖像、简介、档期、服务、客户、奖项、邮箱 | — |
| 自定义光标 | 悬停卡片或列表行时出现带 View / Open / Next 的圆片 | 只在鼠标设备上启用；原生光标只在这些元素上隐藏 |
| 胶片颗粒 | 一层静态 CSS 噪点 | 不占用 GPU |
| SEO | 服务端渲染、meta/OG、canonical、JSON-LD、`/sitemap.xml`、`/robots.txt`、`/llms.txt`；任意页面加 `.md` 或带 `Accept: text/markdown` 请求头返回 Markdown | — |
| 降级 | 触屏设备、没有 WebGL2、软件渲染（`failIfMajorPerformanceCaveat`）的情况下，退回普通 HTML 加原生滚动，布局依然完整 | WebGL 上下文丢失时自动刷新，30 秒内最多一次，不会无限刷新 |

## 目录结构

```
app/
├── gl/                      WebGL 层（纯 TS，不依赖 Vue）
│   ├── index.ts             GL 单例与每帧顺序：探测 → 滚动 → 页面回调 → 平面 → 背景 → 轨迹 → 渲染 → 后处理
│   ├── config.ts            ← 所有可调参数
│   ├── Core.ts              渲染器、透视相机（z=0 处 1 单位 = 1px）、离屏渲染目标、resize
│   ├── Scroll.ts            自定义滚动（滚轮、拖拽、惯性、键盘、焦点、位置恢复）
│   ├── DomPlane.ts          DOM 元素与网格同步、显现、悬停、飞行、标题透视投影
│   ├── Planes.ts            平面注册表、悬停高亮、卡片交接与取消
│   ├── Backdrop.ts          背景光
│   ├── Trail.ts / Post.ts   光标轨迹 / 最终后处理
│   ├── Transition.ts        黑洞转场
│   ├── Pointer.ts textures.ts utils.ts FullscreenPass.ts
│   └── shaders/             card.vert/frag, backdrop.frag, trail.frag, post.frag, quad.vert, chunks.ts
├── plugins/gl.client.ts     只在客户端启动 WebGL，挂路由转场和全部兜底
├── composables/             useSite（站点信息与 SEO）、useProjects、useGl（useGl/useGlPlane/useGlScroll/useGlFrame/useBackdrop）
├── components/              TheLoader TheCursor SiteHeader SiteFooter RailCard GlImage NextProject
├── pages/                   index（轨道）、work（列表）、about、projects/[slug]
└── assets/css/main.css      设计令牌与全部手写样式
server/                      内容（data/projects.ts）、/api/projects、Markdown、sitemap、robots、llms.txt
shared/                      types.ts、about.ts（About 页文案）
public/                      images/（8 个项目，每个封面加 3 张图集，外加肖像）、og.jpg、favicon.svg
```

## 改内容

- **作品**：`server/data/projects.ts`。图片放在 `public/images/<slug>/`，宽高要和实际文件一致。
- **About**：`shared/about.ts`。
- **名字、邮箱、社交链接**：`nuxt.config.ts` 里的 `runtimeConfig.public.site`。
- **接入 DatoCMS（可选）**：设置环境变量 `NUXT_DATO_TOKEN`，字段说明见 `server/utils/cms.ts`。

## 可调参数（`app/gl/config.ts`）

| 效果 | 参数 |
|---|---|
| 滚动手感 | `scroll.lerp`（越大越跟手）、`scroll.drag`、`scroll.flick` |
| 弯曲 / 倾斜 | `card.bend`、`card.lean` |
| 悬停 | `card.hoverLift`、`card.hoverZoom`、`card.flow`、`card.dim` |
| RGB 分离 | `card.rgbShift` |
| 背景光 | `backdrop.strength`、`backdrop.follow` |
| 光标轨迹 | `trail.radius`、`trail.decay`、`trail.maxAmp`、`trail.warp`、`trail.shade` |
| 黑洞 | `hole.*`（`cover` / `reveal` 是时长） |
| 飞行 | `flight.duration`、`flight.ease` |
| 兜底时长 | `failsafe.*` |

颜色和尺寸在 `app/assets/css/main.css` 顶部，改的时候和 `config.ts` 的 `colors.bg` 保持一致。

---

## 上传和重新部署（不用在本机运行）

工程一共 93 个文件，少于 GitHub 网页单次上传 100 个文件的上限，可以一次传完。

### 推荐做法：新建仓库，重新导入 Vercel

v2 仓库里有一些 v3 已经删除的文件。Nuxt 会自动导入 `components/`、`composables/`、`pages/` 里的所有文件，旧文件留着会和新代码**重名冲突**，可能导致构建失败或功能出错。所以最稳的做法是用一个干净的仓库：

1. 打开 GitHub，进入旧仓库 → **Settings** → 页面最底部 **Delete this repository**，删掉旧仓库。也可以不删，直接新建一个名字不同的仓库。
2. 点右上角 **+** → **New repository**，起个名字（可以和原来一样），不要勾选 README，点 **Create repository**。
3. 在新仓库页面点 **uploading an existing file**，把解压后 `folio-gl` 文件夹**里面的所有内容**一次拖进去。注意 `.gitignore` 这类点开头的文件也要带上，然后点 **Commit changes**。
4. 打开 Vercel：
   - 如果删了旧仓库：旧的 Vercel 项目会失去连接。进入该项目 → **Settings** → 底部 **Delete Project**，然后 **Add New… → Project**，导入新仓库，直接点 **Deploy**，构建设置不用改。
   - 如果新仓库名字不同：直接 **Add New… → Project** 导入，最后再删掉旧项目。
5. 想继续用 `folio-gl.vercel.app` 这个域名：先删掉旧项目，新项目也命名为 `folio-gl`，或者在新项目 **Settings → Domains** 里添加这个域名。

### 备选做法：在旧仓库里手动删除旧文件

如果不想换仓库，先在 GitHub 网页上逐个打开下面这些文件，点右上角 **⋯ → Delete file**，然后再上传 v3 覆盖其余文件：

- `app/components/LocalTime.vue`
- `app/components/Magnetic.vue`
- `app/components/ProjectBlocks.vue`
- `app/components/ProjectCard.vue`
- `app/components/Reveal.vue`
- `app/components/RevealText.vue`
- `app/composables/useGlFrame.ts`
- `app/composables/useGlPlane.ts`
- `app/composables/useGlScroll.ts`
- `app/composables/useInView.ts`
- `app/composables/useIntro.ts`
- `app/composables/useMagnetic.ts`
- `app/gl/FloatingImage.ts`
- `app/gl/shaders/float.frag`
- `app/gl/shaders/float.vert`
- `public/images/about/studio.webp`
- `public/images/atelier-mori/04.webp`
- `public/images/ember-ash/04.webp`
- `public/images/halcyon-records/04.webp`
- `public/images/lumen-atlas/04.webp`
- `public/images/nordvik-type/04.webp`
- `public/images/parallel-bloom/04.webp`
- `public/images/signal-noise/04.webp`
- `public/images/tidewater/04.webp`
- `server/api/projects/[slug].get.ts`

另外，如果旧仓库里有 `app/pages/.metadata/` 文件夹，也一起删掉。

### 构建报错时

在 Vercel → Deployments → 失败的那一条 → **Building** 里，把完整日志复制出来。
