export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 纯静态站点没有数据库，健康检查只证明进程和渲染都活着。
export async function GET() {
  return Response.json({
    ok: true,
    service: "ratus-page",
    uptimeSeconds: Math.round(process.uptime()),
  });
}
