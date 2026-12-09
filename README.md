# folio-gl — Afterglow

一个可以直接上线的作品集站点：**Nuxt 4 + Three.js + GSAP + Tailwind v4**，部署目标是 **Vercel**。

页面本身是普通的服务端渲染 HTML，负责排版、链接、无障碍和 SEO。所有图片和动效都画在一张全屏 WebGL 画布上，画布每帧读取 DOM 元素的位置，把图片精确摆到对应位置（"DOM 镜像 WebGL"）。

> 内容（Alex Chen、8 个项目、客户、奖项）全部是**虚构示例**，图片是程序生成的抽象光影图。换成你自己的内容见下方[「改成你自己的」](#改成你自己的)。

---

## 设计理念：Afterglow（余晖）

**暗房，图片是唯一的光源。**

- **配色**：近黑的墨色 `#0b0b0c` 作底，骨白 `#ecebe6` 作文字，只用一个强调色**余烬橙** `#ff5a1f`。强调色只出现在很少的地方：状态圆点、光标"View"、转场黑洞的边缘光、选中态。项目页会额外带一个项目自己的色调，作为点缀。
- **空间**：首页的卡片像立在一块光滑黑色地面上，下方有逐渐模糊、淡出的倒影。屏幕是一块微弯的曲面，越靠近左右边缘的卡片越往深处退。
- **触感**：光标划过画面，会像手指拂过绷紧的布面，留下一道慢慢平复的起伏。悬停卡片时，图片内部开始缓慢流动，其他卡片沉入暗处。
- **字体**：Inter Tight（正文、标题）+ Fraunces（少量衬线强调词，用 `*星号*` 标记）+ JetBrains Mono（编号、标签）。字号是 7 级流体阶梯（`text-micro` → `text-giant`），在 360px 到 1600px 宽度之间平滑缩放。
- **网格**：12 栏。页边距 `--gutter` 和栏间距 `--gap` 都是流体值；编号用 `(01)` 这类括号标签。
- **动效**：全站只用两条曲线，`expo.out`（进场、跟随）和 `quart.inOut`（幕布、转场）。CSS 变量和 `app/gl/config.ts` 里的数值保持一致。

---

## 页面与功能

| 页面 | 内容 |
|---|---|
| **开场加载** | 预加载所有封面纹理，计数 000 → 100，幕布向上收起；收起后首页卡片依次展开 |
| **`/` 首页** | 无限循环的横向 WebGL 画廊：滚动速度弯曲 + RGB 分离、曲面屏倾斜、图片在框内视差、悬停时图片微流动、其余卡片变暗、地面倒影；底部显示当前序号/总数、项目名称（滚动切换）、进度条 |
| **`/work` 索引** | 大字号作品列表：悬停时一张 WebGL 图片跟随光标，按光标速度弯曲、倾斜，切换项目时溶解过渡；可按标签筛选（`?tag=webgl`，可分享）；移动端显示缩略图 |
| **`/projects/:slug` 详情** | 从首页点卡片，卡片会直接"飞"成头图；信息栏、引言、编号段落、三种图集版式（全宽 / 错位双列 / 偏移带说明）、数据亮点、客户引语、制作人员；底部"下一个项目"大标题，点击后小图飞成下一页头图 |
| **`/about`** | 宣言、肖像、简介、档期状态、能力、工作方式、获奖、客户 |
| **全站** | 自定义光标（圆点 / 链接环 / Drag / 带文字的 View、Open 圆）、磁吸按钮、页头导航 + 当地时间、移动端全屏菜单、页脚、逐词显现的标题、黑洞转场、光标轨迹、胶片颗粒和暗角 |
| **SEO** | SSR HTML、title/description/OG/Twitter、canonical、JSON-LD、`/sitemap.xml`、`/robots.txt`、`/llms.txt`；任意页面加 `.md` 或带 `Accept: text/markdown` 会返回 Markdown |
| **降级** | 不支持 WebGL2 时退回普通 HTML + 原生滚动；`prefers-reduced-motion` 时关闭弯曲、轨迹、流动，动画缩到极短；触屏设备不使用自定义光标和光标轨迹；WebGL 上下文丢失时自动刷新 |

---

## 目录结构

```
app/
├── gl/                     ← 纯 TS 的 WebGL 层（不依赖 Vue，只在客户端运行）
│   ├── config.ts           ★ 所有可调参数
│   ├── index.ts            GL 单例：每帧依次 scroll → 页面回调 → planes → trail → render → post
│   ├── Core.ts             renderer / 透视相机（z=0 平面上 1 单位 = 1px）/ 离屏 RT / resize
│   ├── Scroll.ts           自定义滚动：滚轮、拖拽惯性、键盘、焦点跟随、无限循环模式
│   ├── DomPlane.ts         DOM 元素 ↔ 网格 + 倒影：显现、悬停、视差、变暗、飞行
│   ├── Planes.ts           注册表 + 卡片 → 详情页的共享元素飞行（handoff / adopt）
│   ├── FloatingImage.ts    /work 页跟随光标的悬浮图
│   ├── Trail.ts            光标高度场（ping-pong：衰减 + 扩散 + 高斯笔触）
│   ├── Post.ts             最终合成：轨迹扭曲 + 黑洞 + 暗角 + 颗粒
│   ├── Transition.ts       黑洞转场 cover / reveal
│   ├── textures.ts         带引用计数的纹理缓存（没人用了 20 秒后释放显存）
│   └── shaders/            card.vert/frag · float.vert/frag · trail.frag · post.frag · chunks.ts
├── plugins/gl.client.ts    启动 GL、路由转场、上下文丢失处理
├── composables/            useGl / useGlPlane / useGlScroll / useGlFrame / useProjects / useSite /
│                           usePageSeo / useIntro / useInView / useMagnetic
├── components/             TheLoader · TheCursor · SiteHeader · SiteFooter · ProjectCard · GlImage ·
│                           ProjectBlocks · NextProject · RevealText · Reveal · Magnetic · LocalTime
├── pages/                  index · work · about · projects/[slug]
└── assets/css/main.css     ★ 设计令牌（颜色、字号、曲线）+ 组件样式
server/
├── data/projects.ts        ★ 本地项目内容
├── utils/cms.ts            内容来源：本地数据或 DatoCMS
├── utils/markdown.ts       Markdown / llms.txt 生成
├── api/                    /api/projects, /api/projects/:slug
├── routes/                 llms.txt · robots.txt · sitemap.xml
└── middleware/markdown.ts  .md / Accept: text/markdown
shared/                     类型定义 + About 页内容（前后端共用）
public/                     images/（42 张 WebP，共约 2.4MB）· og.jpg · favicon.svg
```

核心约定只有一条：**DOM 是唯一的布局来源**。组件只输出普通 HTML，给图片容器加 `ref`，调用 `useGlPlane(el, { src })` 就会被 WebGL 接管。改布局只需要改 Tailwind 类。

---

## 部署到 Vercel（不需要在本机运行任何东西）

### 1. 上传到 GitHub（网页操作）
1. 打开 <https://github.com/new>，新建一个仓库，例如 `folio-gl`。Public 或 Private 都可以，**不要**勾选添加 README。
2. 在新仓库页面点 **uploading an existing file**。
3. 解压 `folio-gl.zip`，进入 `folio-gl` 文件夹，**全选里面的所有文件和文件夹**拖进网页。要拖的是文件夹里面的内容，不要把 `folio-gl` 文件夹本身拖进去。
   - 确认 `.gitignore`、`.env.example` 这类以点开头的文件也拖进去了。Windows 资源管理器默认会隐藏它们，要在「查看 → 显示 → 隐藏的项目」里打开显示。缺了这两个文件也能构建成功。
   - 网页一次最多上传 100 个文件，这个工程共 115 个文件，所以要分两次上传：第一次拖除了 `public` 以外的所有内容（71 个），提交；第二次进入仓库页面，再点 Add file → Upload files，单独拖 `public` 文件夹（44 个）。
4. 点 **Commit changes**。

### 2. 在 Vercel 导入
1. 打开 <https://vercel.com/new>，用 GitHub 登录，选择刚才的仓库，点 **Import**。
2. Framework Preset 会自动识别为 **Nuxt.js**。Build Command、Output Directory 保持默认。
3. （可选）Environment Variables：
   - `NUXT_PUBLIC_SITE_URL` = 你的正式域名，例如 `https://alexchen.studio`。不填也能运行，会自动使用访问时的域名。
   - `NUXT_DATO_TOKEN` = DatoCMS 只读 token。不填就使用本地内容。
4. 点 **Deploy**，大约 1–2 分钟后得到一个 `xxx.vercel.app` 链接。

以后在 GitHub 网页上修改或上传文件，Vercel 都会自动重新部署。

> 构建失败时，在 Vercel 项目的 **Deployments → 失败的那次 → Building** 里复制完整日志，发给我修。

---

## 改成你自己的

| 要改什么 | 位置 |
|---|---|
| 名字、职位、简介、城市、时区、邮箱、社交链接 | `nuxt.config.ts` → `runtimeConfig.public.site` |
| 项目（文字、标签、色调、图片、正文版式） | `server/data/projects.ts`；图片放在 `public/images/<slug>/` |
| About 页内容 | `shared/about.ts` |
| 配色、字体、字号、曲线 | `app/assets/css/main.css` 顶部的 `@theme` |
| 动效和 WebGL 参数 | `app/gl/config.ts` |
| 分享图、网站图标 | `public/og.jpg`（1200×630）、`public/favicon.svg` |

图片建议使用 WebP，宽约 2000px，单张不超过 400KB，并在数据里写准 `width`/`height`，卡片比例就是按它们计算的。

### 可调参数（`app/gl/config.ts`）

| 参数 | 作用 |
|---|---|
| `scroll.lerp` / `drag` / `flick` | 滚动跟手程度、拖拽倍率、松手后的惯性 |
| `card.bend` / `lean` / `rgbShift` | 速度弯曲幅度、边缘倾斜深度、色差强度 |
| `card.flow` / `hoverLift` / `dim` | 悬停时的流动、前移距离、其他卡片变暗程度 |
| `card.parallax` / `reflect` / `reflectGap` | 框内视差、倒影透明度、倒影与卡片的间距 |
| `floating.*` | /work 悬浮图的尺寸、跟随速度、弯曲和倾斜 |
| `trail.*` | 光标轨迹的粗细、持续时间、强度 |
| `hole.*` | 黑洞的透镜、旋转、色差、波动、边缘光和时长 |
| `post.grain` / `vignette` | 胶片颗粒、暗角 |
| `dpr.max` / `dpr.small` | 像素比上限，是影响性能最大的一个参数 |

---

## 本地开发（可选）
```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm run preview
```
需要 Node.js 20.19 或更高版本。
