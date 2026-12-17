// 静态资源前缀。挂在共享 ALB 子路径下时构建期注入 NEXT_PUBLIC_BASE_PATH，
// public/ 里的文件不会自动带前缀，必须走这里。
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function asset(path) {
  return `${BASE_PATH}${path}`;
}

// 首页地址。子路径部署时回到 /channel/xxx 而不是站点根。
export const HOME_HREF = BASE_PATH || "/";
