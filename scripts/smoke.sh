#!/usr/bin/env bash
# 冒烟：起容器 → 等健康 → 核对关键文案和静态资源 → 收尾。
# 用法：bash scripts/smoke.sh [镜像名] [端口]
set -euo pipefail

IMAGE="${1:-ratus-page:latest}"
PORT="${2:-3101}"
BASE_PATH="${NEXT_PUBLIC_BASE_PATH:-}"
NAME="ratus-page-smoke-$$"

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$NAME" -p "$PORT:3000" \
  -e "NEXT_PUBLIC_BASE_PATH=$BASE_PATH" "$IMAGE" >/dev/null

echo "→ 等待 http://127.0.0.1:$PORT$BASE_PATH/api/health"
for i in $(seq 1 40); do
  if curl -fsS "http://127.0.0.1:$PORT$BASE_PATH/api/health" >/dev/null 2>&1; then break; fi
  sleep 1
  if [ "$i" = 40 ]; then echo "✗ 30s 内服务未就绪"; docker logs "$NAME"; exit 1; fi
done

echo "→ 抓首页"
# 不带结尾斜杠：Next 的 trailingSlash=false 会对 `/xxx/` 回 308，curl 不跟随后拿不到正文。
HOME="http://127.0.0.1:$PORT${BASE_PATH}"
HTML=$(curl -fsSL "$HOME")

FAIL=0
check() { # check <描述> <字符串>
  if grep -qF "$2" <<<"$HTML"; then echo "  ✓ $1"; else echo "  ✗ 缺少：$1"; FAIL=1; fi
}
check "标题" "把你的想法，"
check "副标题" "和智能助手一起，把资料变成文章、图集和小应用"
check "示例区" "想法不必一样，"
check "频道区" "资料、过程和作品，都在你的频道里"
check "开发状态" "Ratus 正在开发中"
check "页脚" "© 2026 Ratus"
check "logo 资源路径" "$BASE_PATH/assets/ratus-lockup.svg"

check_status() { # check_status <描述> <路径>
  code=$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT$2")
  if [ "$code" = "200" ]; then echo "  ✓ $1 ($code)"; else echo "  ✗ $1 ($code)"; FAIL=1; fi
}
echo "→ 静态资源"
check_status "lockup.svg" "$BASE_PATH/assets/ratus-lockup.svg"
check_status "logotype.svg" "$BASE_PATH/assets/ratus-logotype.svg"
check_status "icon.svg" "$BASE_PATH/icon.svg"

if [ "$FAIL" = "1" ]; then echo "✗ 冒烟未通过"; exit 1; fi
echo "✓ 冒烟通过"
