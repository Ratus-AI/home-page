/** @type {import('next').NextConfig} */
const nextConfig = {
  // 部署在共享 ALB 的 /channel/xxx 下时由构建参数注入；本地默认根路径。
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  // 容器镜像只要 runtime 必需的文件，node_modules 不用整体拷进去。
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/:path*",
        headers: [{ key: "X-Content-Type-Options", value: "nosniff" }],
      },
    ];
  },
};

export default nextConfig;
