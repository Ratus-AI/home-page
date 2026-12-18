# syntax=docker/dockerfile:1
# 多阶段：deps → builder → runner。runner 只装 standalone 产物，镜像更小。
FROM node:25-bookworm AS deps
WORKDIR /app
# pnpm-workspace.yaml 必须一起 COPY：allowBuilds 开关在那里，
# 少了它会触发 ERR_PNPM_IGNORED_BUILDS，pnpm 11 直接非零退出。
# 不要用 `|| npm ci` 兜底：仓库只有 pnpm-lock.yaml，没有 package-lock.json。
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Node 25 不再捆绑 corepack，改用 npm 装固定版本的 pnpm；
# 版本必须与 package.json 的 packageManager 一致。
RUN npm install -g pnpm@11.7.0 \
 && pnpm install --frozen-lockfile

FROM node:25-bookworm AS builder
WORKDIR /app
# 部署在共享 ALB 子路径下时由 CI 传入（如 /channel/ratus）；本地/根路径默认空。
# NEXT_PUBLIC_* 是构建期变量，next build 会把它内联进客户端产物，改路径必须重建镜像。
ARG NEXT_PUBLIC_BASE_PATH=""
ENV NEXT_PUBLIC_BASE_PATH=${NEXT_PUBLIC_BASE_PATH}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN node node_modules/next/dist/bin/next build

FROM node:25-bookworm-slim AS runner
WORKDIR /app
ARG NEXT_PUBLIC_BASE_PATH=""
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_BASE_PATH=${NEXT_PUBLIC_BASE_PATH} \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# standalone 自带 runtime 所需的 node_modules 子集，不含构建工具。
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
# 两件与安全有关的事：
#   1. apt upgrade 拉入已修复的 Debian 包（trivy 会扫 base image）
#   2. 删掉 node 镜像自带的 npm / corepack / yarn —— 运行时只跑 node server.js，
#      这些工具带了一大堆 node-pkg 漏洞（cross-spawn、brace-expansion 等），删完直接清零。
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && rm -rf /var/lib/apt/lists/* \
 && rm -rf /usr/local/lib/node_modules/npm \
           /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn-* \
 && chown -R node:node /app
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+(process.env.NEXT_PUBLIC_BASE_PATH||'')+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
