# Ratus — 把你的想法，做出来

[![CI](https://github.com/Ratus-AI/home-page/actions/workflows/ci.yml/badge.svg)](https://github.com/Ratus-AI/home-page/actions/workflows/ci.yml)
[![Image](https://github.com/Ratus-AI/home-page/actions/workflows/image.yml/badge.svg)](https://github.com/Ratus-AI/home-page/actions/workflows/image.yml)
[![CodeQL](https://github.com/Ratus-AI/home-page/actions/workflows/codeql.yml/badge.svg)](https://github.com/Ratus-AI/home-page/actions/workflows/codeql.yml)

官网首页的 Next.js 复刻版。技术栈对齐 `blacktalk-challenge`：Next.js 15 App Router +
JSX + pnpm + 多阶段 Dockerfile。

原站是单文件静态页（`~/Downloads/Ratus.html`，CSS 内联、logo 为 base64 SVG），
这里只做工程化重排：样式按组件域拆成 8 个文件、DOM 拆成组件、Logo 抽成
`public/assets/*.svg`。视觉与文案零改写。

## 复刻保真度

| 项         | 做法                                           | 校验                                                            |
| ---------- | ---------------------------------------------- | --------------------------------------------------------------- |
| CSS        | 原站 `<style>` 按组件域拆成 `app/styles/*.css` | 按 layout import 顺序拼回，120 条规则与原 `styles.css` 逐字相同 |
| DOM / 文案 | 按原结构拆组件，class 名一律不改               | 归一化后与首页基线逐 token 相同（382 个）                       |
| favicon    | 原 data URI 解码成 `app/icon.svg`              | 与原内联 SVG 相同                                               |
| Logo       | 原内联 SVG 抽出成文件                          | 与 `ratus-lockup.svg` / `ratus-logotype.svg` 相同               |
| 渲染结果   | 8 档宽度（360→1920）无头 Chrome 截图           | SHA-256 与原站逐像素相同                                        |

首页与原件的以下差异由 `scripts/lib/parity.mjs` 处理，其余部分严格比对。

- 顶部导航改为「关于我们」并指向 `/about`，校验时按部署子路径生成预期链接。
- 品牌与页脚的 `href="#"` 改成 `/`（避免跳回锚点后 URL 停在 `#`）。
- 页脚增加 [沪ICP备2026070179号](https://beian.miit.gov.cn/) 和
  [沪公网安备31010402337560号](https://beian.mps.gov.cn/#/query/webSearch?code=31010402337560)。
  比对前移除这两条链接、分隔符和备案图标，外链地址由单测单独校验。

## 目录

```text
app/
  layout.jsx           metadata / viewport；CSS import 顺序的唯一来源
  page.jsx             首页组装
  about/               关于我们页面及其独立样式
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
  render-deployment.py 把镜像 tag / basePath 渲染进 K8s 清单
test/
  fixtures/            原件基线：original.html / original.css
  parity.test.js       样式与 DOM 保真度
  a11y.test.js         无障碍与 SEO 回归
deploy/k8s/            ConfigMap、nginx sidecar、Deployment、Service
public/assets/         ratus-lockup.svg / ratus-logotype.svg / police-filing.png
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

子路径构建时，`pnpm test` 和 `pnpm parity` 都要带上同样的 `NEXT_PUBLIC_BASE_PATH`，
否则产物里的首页链接 `/channel/xxx` 会被当成偏差：

```bash
NEXT_PUBLIC_BASE_PATH=/channel/ratus node node_modules/next/dist/bin/next build
NEXT_PUBLIC_BASE_PATH=/channel/ratus pnpm test
```

## Docker

本地或单机用。要上服务器看下一节「单机 Ubuntu 部署」。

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

## 单机 Ubuntu 部署（推荐路径）

**不需要改任何代码。** Dockerfile 和 `docker-compose.yml` 本来就能直接在单机跑，
K8s 那套（`deploy/k8s/`、`deploy-dev.yml`）只是额外选项，单机用不到。

```bash
# 1. 装 Docker（官方脚本，Ubuntu 22.04/24.04 都行）
curl -fsSL https://get.docker.com | sh

# 2. 拉代码
git clone https://github.com/Ratus-AI/home-page.git
cd home-page

# 3. 构建并起容器（首次构建约 1-2 分钟，之后有缓存）
docker compose up -d --build

# 4. 验证
curl -sS http://127.0.0.1:3000/api/health     # {"ok":true,...}
curl -sS http://127.0.0.1:3000/ | head -c 200  # 首页 HTML
```

容器默认只绑 `127.0.0.1:3000`，不直接对外。要直接对外就用
`BIND_ADDR=0.0.0.0 docker compose up -d`。

### 配域名 + HTTPS

单机上有两件事要做：反向代理到 3000、给域名上证书。nginx 示例见
[`deploy/ubuntu/nginx.conf`](deploy/ubuntu/nginx.conf)：

```bash
sudo apt install -y nginx
sudo cp deploy/ubuntu/nginx.conf /etc/nginx/sites-available/ratus-page
# 把里面的 server_name 改成你的域名
sudo ln -s /etc/nginx/sites-available/ratus-page /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# 证书（自动改 nginx 配置并加 443 + 跳转）
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d ratus.cn -d www.ratus.cn
```

### 更新与回滚

```bash
git pull && docker compose up -d --build   # 更新
docker compose logs -f --tail 50           # 看日志
docker compose down                        # 停掉
```

镜像不可变、无持久化数据，回滚就是 `git checkout <上一个 commit>` 后重新 build。

### 国内服务器的两个坑

- **拉 Docker Hub 慢/超时**：给 Docker 配镜像源（`/etc/docker/daemon.json` 的
  `registry-mirrors`），或者本地 build 好 `docker save` 传上去 `docker load`。
- **npm registry 慢**：`pnpm install` 在构建阶段跑，可在 Dockerfile 里换成国内源，
  或用代理构建。构建完的镜像不依赖网络。

### 验证部署成功

```bash
# 页脚应该能看到备案号
curl -sS http://127.0.0.1:3000/ | grep -o '沪ICP备2026070179号'
# 静态资源 200
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3000/assets/ratus-lockup.svg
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
- runner 阶段做了两件安全相关的事：`apt-get upgrade` 拉入已修复的 Debian 包；删掉 node
  镜像自带的 `npm` / `corepack` / `yarn`（运行时只跑 `node server.js`，这些工具带了一堆
  已报漏洞的依赖）。
- 以 `USER 1000:1000`（即 `node` 用户）运行，`HEALTHCHECK` 打 `/api/health`。
- 镜像不可变，重建即回滚。`docker images` 报约 573 MB，容器内 `/app` 实际 64 MB，
  其余是 node 基础镜像。

## CI

| 工作流                  | 触发             | 做什么                                                          |
| ----------------------- | ---------------- | --------------------------------------------------------------- |
| `ci.yml` → static       | push / PR        | eslint、prettier、yamllint、锁文件与 package.json 同步          |
| `ci.yml` → test         | push / PR        | 根路径构建 → 单测 → 保真度 → 子路径构建 → 再校验                |
| `ci.yml` → docker       | push / PR        | 按线上子路径真构建镜像 → 冒烟 → 容器内体检（体积 + 无 devDeps） |
| `image.yml`             | main / tag       | 推 GHCR，附 SBOM 与 provenance，Trivy 扫高危                    |
| `codeql.yml`            | push / PR / 每周 | JavaScript 代码扫描（security-extended）                        |
| `dependency-review.yml` | PR               | 依赖变更审查（仓库未开 Dependency graph 时自动跳过并打 notice） |
| `deploy-dev.yml`        | PR / dev         | PR 只跑检查；dev 推镜像到 Harbor 并发布到 dev 集群              |

约定：

- 所有 action 固定到 commit SHA，并在行尾注释版本号。
- checkout 一律 `persist-credentials: false`，避免凭据留在工作区。
- `${{ }}` 不进 `run:`，统一走 `env:`，防止模板注入。
- dependabot 的 `cooldown` 与 `pnpm-workspace.yaml` 的 `minimumReleaseAge: 10080` 对齐，
  新版本先放 7 天；同时开了 `trustPolicy: no-downgrade`。

## 安全

- 镜像扫描：`trivy image --severity CRITICAL,HIGH --ignore-unfixed` 当前 **0 个**。
  历史：初版扫出 55 个（node 自带 npm 37 个 + Debian 包 18 个 + postcss 2 个），
  已在 Dockerfile 与 `pnpm-workspace.yaml` 里逐项处理。
- `postcss` 用 pnpm override 强制 8.5.18+（next 15 默认带 8.4.31，有两个已修复漏洞）；
  升级后 4 档截图仍与原站逐像素一致。
- 依赖入口全部锁定：action 用 SHA、dependabot 有 cooldown、pnpm 有 `blockExoticSubdeps`
  与 `trustPolicy`。

## 依赖更新

dependabot 每周一开 PR，按组聚合（eslint / react / actions / docker / npm）。

> 注意：next 15 → 16 是大版本升级，CI 会过但行为可能需要人工确认，别直接合。

## 部署还差什么（仅 K8s 路线）

> 单机 Ubuntu 部署**不用看这一节** —— 上面「单机 Ubuntu 部署」照做就能上。
> 下面只适用于走 `deploy-dev.yml` 发到 dev 集群（Harbor + EKS + 共享 ALB）。

代码这边已经就绪（镜像能构、冒烟能过、工作流能跑），
但 `deploy-dev.yml` 目前**一次也没真正发布过** —— 它还缺下面这些。
按“谁能做”分三组，详细步骤见 [DEPLOYMENT.md](DEPLOYMENT.md)。

### 仓库管理员（本仓库 Settings）

- [ ] **建 `dev` 分支**：`deploy-dev.yml` 的发布 job 条件是
      `github.ref == 'refs/heads/dev'`，而现在远端只有 `main`，
      所以永远只跑检查、不发布。
      `git push origin main:refs/heads/dev`
- [ ] **配 `HARBOR_USER` / `HARBOR_TOKEN`**：当前仓库和 `dev` 环境下的 Secrets 都是 **0 个**，
      推镜像这一步会直接失败。
- [ ] **建 `dev` Environment**：工作流里写了 `environment: dev`，当前 Environments 也是 **0 个**。
      （首次跑会自动建，但建议先建好并限制分支，顺便把上面两个 Secret 放进去。）
- [ ] **确认 `DEV_BASE_PATH`**：`deploy-dev.yml` 里按 `/channel/home` 写的，
      改路径要同步改 `deploy/k8s/home-page.yaml` 的 ConfigMap 与 nginx 配置。
- [ ] **确认 `CODEOWNERS`**：`@Ratus-AI/maintainers` 是占位团队名，
      团队不存在时 GitHub 会静默忽略这条规则。
- [ ] **开启 Dependency graph**：Settings → Security → 打开后 `dependency-review.yml`
      自动生效（现在会探测到不可用并跳过，不会红）。

### infra 仓库 / 集群侧

- [ ] **共享 ALB 路由**：`/channel/home` 转发到本应用的 Service。
- [ ] **TargetGroupBinding `home-page-public`**：`deploy-dev.yml` 会检查它，
      不存在就停在“检查 dev 前置资源”这一步。
- [ ] **`ratus-pull` 镜像拉取 Secret**（命名空间 `ratus`）。
- [ ] **命名空间标签**：`ratus` 需要 `eks.amazonaws.com/pod-readiness-gate-inject: enabled`，
      否则 Pod 不会注入 ALB readiness gate，发布后的校验会失败。
- [ ] **先 apply `deploy/k8s/service.yaml`**，再应用 TargetGroupBinding ——
      绑定必须在首个 Pod 创建前就绪。

### AWS / 权限

- [ ] **OIDC 角色信任**：`dev-github-deployer` 的信任策略得允许本仓库
      （`repo:Ratus-AI/home-page:*`）。如果它只信任了 `blacktalk-page`，
      `configure-aws-credentials` 会直接报错。
- [ ] **Harbor 推送权限**：`ratus/home-page` 这个仓库路径要么存在，要么允许自动创建。

### 可选

- [ ] **GHCR 镜像可见性**：`image.yml` 推到 GHCR 的包默认是私有的，
      要给集群/其他人拉就得改成 public 或配 pull token。
- [ ] 本地还留着一个 `merge-test` 分支（已 fast-forward 进 `main`），可以删：
      `git branch -d merge-test`。

装提交前钩子（跑 eslint + 单测）：

```bash
git config core.hooksPath .githooks
```

## 部署

K8s 部署见 [DEPLOYMENT.md](DEPLOYMENT.md) 与 `deploy/k8s/`。
与 `blacktalk-challenge` 的差别：首页是纯静态页，没有 PVC、没有数据库，所以可以滚动升级。

> 首次发布前，先把上面「部署还差什么」里的仓库项做完，否则 `deploy-dev.yml` 只会跑检查。
