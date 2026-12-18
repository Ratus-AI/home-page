# Ratus — 把你的想法，做出来

官网首页的 Next.js 复刻版。技术栈对齐 `blacktalk-challenge`：Next.js 15 App Router +
JSX + pnpm + 多阶段 Dockerfile。

原站是单文件静态页（`~/Downloads/Ratus.html`，CSS 内联、logo 为 base64 SVG），
这里只做工程化重排：样式按组件域拆成 8 个文件、DOM 拆成组件、Logo 抽成
`public/assets/*.svg`。视觉与文案零改写。

## 复刻保真度

| 项         | 做法                                           | 校验                                                            |
| ---------- | ---------------------------------------------- | --------------------------------------------------------------- |
| CSS        | 原站 `<style>` 按组件域拆成 `app/styles/*.css` | 按 layout import 顺序拼回，120 条规则与原 `styles.css` 逐字相同 |
| DOM / 文案 | 按原结构拆组件，class 名一律不改               | 归一化后与原页 `body` 逐 token 相同（385 个）                   |
| favicon    | 原 data URI 解码成 `app/icon.svg`              | 与原内联 SVG 相同                                               |
| Logo       | 原内联 SVG 抽出成文件                          | 与 `ratus-lockup.svg` / `ratus-logotype.svg` 相同               |
| 渲染结果   | 8 档宽度（360→1920）无头 Chrome 截图           | SHA-256 与原站逐像素相同                                        |

唯一有意的改动：品牌与页脚的 `href="#"` 改成 `/`（避免跳回锚点后 URL 停在 `#`）。
`scripts/lib/parity.mjs` 里登记了这一处偏差，其余一律严格比对。

## 目录

```text
app/
  layout.jsx           metadata / viewport；CSS import 顺序的唯一来源
  page.jsx             首页组装
  styles/              原站样式按组件域拆分，import 顺序即层叠顺序
    base.css           变量、盒模型、文档基线、容器、跳转链接
    header.css         顶栏：logo、导航、开发中标记
    hero.css           首屏：标题区与右侧四块拼贴
    examples.css       示例区：三张卡片与卡片内画面
    channel.css        频道区：三步说明
    development.css    开发中 CTA
    footer.css         页脚
    responsive.css     响应式断点与减少动效，必须排在最后
  site.css             复刻补充：Next 基线、SVG 不溢出（不参与原站比对）
  icon.svg             favicon（原站 data URI 解出来的）
  api/health/route.js  容器健康检查用
components/landing/    8 个组件，与 styles/ 的分组一一对应
lib/asset.js           子路径部署时的资源前缀
scripts/
  check-parity.mjs     保真度校验 CLI（构建产物或运行中的站点）
  lib/parity.mjs       分词、diff、规则单元解析
  smoke.sh             起容器 → 核文案 → 核静态资源
test/
  fixtures/            原件基线：original.html / original.css
  parity.test.js       样式与 DOM 保真度
  a11y.test.js         无障碍与 SEO 回归
public/assets/         ratus-lockup.svg / ratus-logotype.svg
```

## 本地开发

```bash
pnpm install
pnpm dev                 # http://localhost:3000
pnpm verify              # lint + format + build + test + parity，提交前跑这个
```

单个命令：

```bash
pnpm lint                # eslint（含 .jsx）
pnpm format:check        # prettier
pnpm test                # node --test，DOM 用例需要先 build
pnpm parity              # 对 .next/server/app/index.html 做保真度校验
pnpm parity http://127.0.0.1:3000   # 对运行中的服务校验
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

## CI

| 工作流                  | 触发             | 做什么                                                 |
| ----------------------- | ---------------- | ------------------------------------------------------ |
| `ci.yml` → static       | push / PR        | eslint、prettier、yamllint、锁文件与 package.json 同步 |
| `ci.yml` → test         | push / PR        | 根路径构建 → 单测 → 保真度 → 子路径构建 → 再校验       |
| `ci.yml` → docker       | push / PR        | 按线上子路径真构建镜像 → 冒烟 → 体积上限 → 健康检查    |
| `image.yml`             | main / tag       | 推 GHCR，附 SBOM 与 provenance，Trivy 扫高危           |
| `codeql.yml`            | push / PR / 每周 | JavaScript 代码扫描（security-extended）               |
| `dependency-review.yml` | PR               | 依赖变更审查，高危直接拦                               |
| `deploy-dev.yml`        | PR / dev         | PR 只跑检查；dev 推镜像到 Harbor 并发布到 dev 集群     |

约定：

- 所有 action 固定到 commit SHA，并在行尾注释版本号。
- checkout 一律 `persist-credentials: false`，避免凭据留在工作区。
- `${{ }}` 不进 `run:`，统一走 `env:`，防止模板注入。
- dependabot 的 `cooldown` 与 `pnpm-workspace.yaml` 的 `minimumReleaseAge: 10080` 对齐，
  新版本先放 7 天。

装提交前钩子（跑 eslint + 单测）：

```bash
git config core.hooksPath .githooks
```

## 镜像说明

- 三阶段：`deps`（pnpm 装依赖）→ `builder`（next build）→ `runner`（slim + standalone）。
- `output: "standalone"`，runner 只带 runtime 需要的 node_modules 子集；不用 `next/image`，
  所以 `sharp` 在 `pnpm-workspace.yaml` 里明确 `allowBuilds: false`。
- 以 `node` 用户运行，`HEALTHCHECK` 打 `/api/health`。
- 镜像不可变，重建即回滚；`docker images` 报 515 MB，容器内 `/app` 实际只有 64 MB，
  其余是 node 基础镜像。

## 部署

K8s 部署见 [DEPLOYMENT.md](DEPLOYMENT.md) 与 `deploy/k8s/`。
与 `blacktalk-challenge` 的差别：首页是纯静态页，没有 PVC、没有数据库，所以可以滚动升级。
