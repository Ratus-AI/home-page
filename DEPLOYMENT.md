# 部署到 dev

本仓库负责应用镜像、Service、Deployment 和 ConfigMap。
**infra 仓库**负责共享 ALB 入口、证书/DNS、TargetGroupBinding。

- dev 入口：`https://app.ratus.ai/channel/home`（infra 配好共享路径后）
- 应用名：`home-page`，命名空间：`ratus`
- 镜像：`harbor.office.us.ratus.ai/ratus/home-page:<git-sha>-<run-id>-<run-attempt>`，`linux/amd64`

与 `blacktalk-challenge` 的差别：首页是纯静态页，**没有 PVC、没有数据库**，
所以没有 `ReadWriteOncePod` 约束，升级用滚动更新（`maxUnavailable: 0`），发布期间不中断。

## 首次准备（infra 侧）

按 infra 仓库的首次发布手册应用共享 ALB 路由和 `home-page-public` TargetGroupBinding。
先应用 [Service](deploy/k8s/service.yaml)，再应用 Terraform 输出的 TargetGroupBinding ——
绑定必须在首个 Pod 创建前就绪，EKS 才会注入 ALB readiness gate。

Harbor 运维人员按手册配置 `HARBOR_USER` 和 `HARBOR_TOKEN`。工作流可读取仓库级或
`dev` Environment 的 Actions Secrets，并通过现有 `dev-github-deployer` 角色访问 EKS。

## 发布

代码合并到 `dev` 后，在 GitHub Actions 手动运行 **Dev checks and deployment**：

1. 打开 [发布工作流](https://github.com/Ratus-AI/home-page/actions/workflows/deploy-dev.yml)
2. 点 **Run workflow**，选择 **dev** 分支。
3. 工作流跑 lint、子路径构建、单测和保真度校验，然后通过 GitHub OIDC 连接 `dev-eks`，
   检查前置资源并对清单执行服务端 dry-run。前置检查通过后才推送镜像、应用清单，
   并验证 rollout、ALB readiness gate 和公网入口。

PR 和 push 到 `dev` 只跑检查，不发布。

## 验证

```bash
kubectl --context home-page-dev -n ratus rollout status deploy/home-page
kubectl --context home-page-dev -n ratus exec deploy/home-page -c app -- \
  node -e "fetch('http://127.0.0.1:3000'+(process.env.NEXT_PUBLIC_BASE_PATH||'')+'/api/health').then(async r=>{const h=await r.json();console.log(h);if(!r.ok||!h.ok)process.exit(1)})"
```

公网入口：

```bash
curl -sSL -o /dev/null -w '%{http_code}\n' https://app.ratus.ai/channel/home
curl -sS https://app.ratus.ai/channel/home/api/health
```

浏览器里确认首页静态资源带 `/channel/home/_next/static/` 前缀。

## 回滚

```bash
kubectl --context home-page-dev -n ratus rollout undo deploy/home-page
```

镜像不可变、无持久化状态，回滚只是换回上一个镜像 tag，没有数据风险。

## 本地检查

```bash
pnpm install --frozen-lockfile
pnpm verify                                      # lint + format + build + test + parity
NEXT_PUBLIC_BASE_PATH=/channel/home node node_modules/next/dist/bin/next build
NEXT_PUBLIC_BASE_PATH=/channel/home node node_modules/next/dist/bin/next start -p 4000
# 打开 http://localhost:4000/channel/home
```

渲染清单确认无误：

```bash
IMAGE=harbor.office.us.ratus.ai/ratus/home-page:abc123 \
NEXT_PUBLIC_BASE_PATH=/channel/home \
python3 scripts/render-deployment.py | head -40
```

## 单机 Docker（不走 K8s）

```bash
docker build -t ratus-page .
docker run -d --name ratus-page -p 3000:3000 ratus-page
```

挂在子路径下时构建期与运行期都要传：

```bash
docker build --build-arg NEXT_PUBLIC_BASE_PATH=/channel/home -t ratus-page .
docker run -d -p 3000:3000 -e NEXT_PUBLIC_BASE_PATH=/channel/home ratus-page
```
