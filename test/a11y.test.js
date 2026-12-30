// 无障碍与 SEO 的回归门：原件本身做得不错，拆组件时最容易悄悄弄丢。
// 只在有构建产物时跑，断言针对真实渲染结果而不是源码。

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

const BUILD_HTML = ".next/server/app/index.html";
const skip = !existsSync(BUILD_HTML);
const htmlReady = skip ? async () => "" : () => readFile(BUILD_HTML, "utf8");

test("文档语言是 zh-CN", { skip }, async () => {
  assert.match(await htmlReady(), /<html lang="zh-CN"/);
});

test("标题与描述非空且唯一", { skip }, async () => {
  const html = await htmlReady();
  const titles = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]);
  assert.equal(titles.length, 1);
  assert.ok(titles[0].includes("Ratus"));
  assert.match(html, /<meta name="description" content="[^"]{20,}"/);
});

test("只有一个 h1，且小节都用 h2/h3 递进", { skip }, async () => {
  const html = await htmlReady();
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, "h1 必须唯一");
  assert.ok((html.match(/<h2[\s>]/g) ?? []).length >= 3);
  assert.ok((html.match(/<h3[\s>]/g) ?? []).length >= 3);
});

test("跳转链接指向存在的 main", { skip }, async () => {
  const html = await htmlReady();
  const target = html.match(/class="skip"[^>]*href="#([\w-]+)"/)?.[1];
  assert.ok(target, "缺少跳至主要内容链接");
  assert.match(html, new RegExp(`id="${target}"`));
});

test("导航与画面容器都有可读名称", { skip }, async () => {
  const html = await htmlReady();
  assert.match(html, /<nav[^>]*aria-label="[^"]+"/);
  assert.match(html, /aria-labelledby="/);
});

test("关于我们页面标明当前导航，插画和返回首页链接支持部署子路径", { skip }, async () => {
  const html = await readFile(".next/server/app/about.html", "utf8");
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  assert.match(html, /<title>关于我们 — Ratus<\/title>/);
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1);
  const current = html.match(/<a[^>]*aria-current="page"[^>]*>关于我们<\/a>/)?.[0];
  assert.ok(current?.includes(`href="${basePath}/about"`));
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main?.includes(`src="${basePath}/assets/reading-collage.svg"`));
  assert.ok(main?.includes(`href="${basePath || "/"}"`));
});

test("每个 aria-labelledby 都能找到目标 id", { skip }, async () => {
  const html = await htmlReady();
  const refs = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/));
  assert.ok(refs.length > 0, "应有带 aria-labelledby 的分区");
  for (const id of refs) {
    assert.match(html, new RegExp(`id="${id}"`), `aria-labelledby 指向的 #${id} 不存在`);
  }
});

test("所有图片都有 alt 与尺寸，避免布局抖动", { skip }, async () => {
  const html = await htmlReady();
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length >= 2, "首页应有品牌与页脚 logo");
  for (const img of imgs) {
    assert.match(img, /\balt="/, `图片缺少 alt：${img}`);
    assert.match(img, /\bwidth="/, `图片缺少 width：${img}`);
    assert.match(img, /\bheight="/, `图片缺少 height：${img}`);
  }
});

test("没有指向首页锚的死链，也不依赖外部资源", { skip }, async () => {
  const html = await htmlReady();
  assert.equal((html.match(/href="#"/g) ?? []).length, 0, 'href="#" 会把 URL 停在 #');
  const external = html.match(/(?:src|href)="https?:\/\/[^"]*"/g) ?? [];
  assert.deepEqual(
    external,
    [
      'href="https://beian.miit.gov.cn/"',
      'href="https://beian.mps.gov.cn/#/query/webSearch?code=31010402337560"',
    ],
    "外链应仅包含工信部和公安部的备案查询链接",
  );
});

test("正文没有内联样式，样式全部走 CSS 文件", { skip }, async () => {
  const html = await htmlReady();
  assert.equal((html.match(/<body[\s\S]*style="/g) ?? []).length, 0);
});
