# Ratus — 把你的想法，做出来

官网首页的 Next.js 复刻版。技术栈对齐 `blacktalk-challenge`：Next.js 15 App Router +
JSX + pnpm + 多阶段 Dockerfile。

原站是单文件静态页（`~/Downloads/Ratus.html`，CSS 内联、logo 为 base64 SVG），
这里只做工程化重排：样式原样落进 `app/globals.css`，DOM 拆成组件，Logo 抽成
`public/assets/*.svg`。视觉与文案零改写。

## 复刻保真度

| 项 | 做法 | 校验 |
|---|---|---|
| CSS | 原站 `<style>` 整块复制成 `app/globals.css` | 与原 `styles.css` 逐字节相同（16371 B） |
| DOM / 文案 | 按原结构拆组件，class 名一律不改 | 归一化后与原页 `body` 逐字节相同 |
| favicon | 原 data URI 解码成 `app/icon.svg` | 与原内联 SVG 相同 |
| Logo | 原内联 SVG 抽出成文件 | 与 `ratus-lockup.svg` / `ratus-logotype.svg` 相同 |

唯一有意的改动：品牌与页脚的 `href="#"` 改成 `/`（避免跳回锚点后 URL 停在 `#`）。

## 目录

```text
app/
  layout.jsx           metadata / viewport（title、og、theme-color）
  page.jsx             首页组装
  globals.css          原站样式，逐字节复制，不在这里改视觉
  site.css             复刻补充：Next 基线、SVG 不溢出
  icon.svg             favicon（原站 data URI 解出来的）
  api/health/route.js  容器健康检查用
components/landing/
  SiteHeader.jsx       顶栏 + 导航
  Hero.jsx             首屏文案
  CreativeBoard.jsx    首屏右侧四块拼贴
  Examples.jsx         三张示例卡（数据驱动）
  ExampleVisuals.jsx   卡片里的文章窗 / 图集 / 阅读清单
  ChannelSection.jsx   频道三步
  DevelopmentCta.jsx   开发中 CTA
  SiteFooter.jsx       页脚
lib/asset.js           子路径部署时的资源前缀
scripts/smoke.sh       起容器 → 核文案 → 核静态资源
public/assets/         ratus-lockup.svg / ratus-logotype.svg
```

## 本地开发

```bash
pnpm install
pnpm dev                 # http://localhost:3000
pnpm build && pnpm start
```

## Docker

```bash
# 构建 + 起容器（推荐）
docker compose up -d --build

# 或者手动
docker build -t ratus-page .
docker run -d --name ratus-page -p 3000:3000 ratus-page
```

打开 <http://localhost:3000>，健康检查 <http://localhost:3000/api/health>。

冒烟（另起容器跑一遍文案与静态资源断言）：

```bash
pnpm smoke
bash scripts/smoke.sh ratus-page:latest 3101
```

## 挂在子路径下

`NEXT_PUBLIC_BASE_PATH` 会被 `next build` 内联进客户端产物，**改路径必须重建镜像**，
构建期和运行期都要传：

```bash
docker build --build-arg NEXT_PUBLIC_BASE_PATH=/channel/ratus -t ratus-page .
docker run -d -p 3000:3000 -e NEXT_PUBLIC_BASE_PATH=/channel/ratus ratus-page
```

`lib/asset.js` 里的 `asset()` 负责给 `public/` 资源补前缀 —— `public/` 不会被 Next
自动加 basePath，绕过它会出现 404。

## 镜像说明

- 三阶段：`deps`（pnpm 装依赖）→ `builder`（next build）→ `runner`（slim + standalone）。
- `output: "standalone"`，runner 只带 runtime 需要的 node_modules 子集；不用 `next/image`，
  所以 `sharp` 在 `pnpm-workspace.yaml` 里明确 `allowBuilds: false`。
- 以 `node` 用户运行，`HEALTHCHECK` 打 `/api/health`。
- 无数据库、无持久化卷；镜像不可变，重建即回滚。
