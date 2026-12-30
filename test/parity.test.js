// 复刻保真度：样式与 DOM 都必须和 test/fixtures 里的原件一致。
// DOM 用例依赖 `pnpm build` 产物；没构建时明确跳过，不会假装通过。

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import {
  FIXTURES,
  cssUnits,
  diffTokens,
  readHomeBaseline,
  readStyleImports,
  tokenizeBody,
} from "../scripts/lib/parity.mjs";

const BUILD_HTML = ".next/server/app/index.html";

// 子路径构建的产物里首页链接是 /channel/xxx，需要告诉分词器才能视为等价。
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

async function readLayout() {
  return readFile("app/layout.jsx", "utf8");
}

test("样式：拆分文件按 layout 顺序拼接后与原件规则集逐字相同", async () => {
  const styleFiles = readStyleImports(await readLayout());
  // site.css 是复刻补充的基线，不属于原站样式表，不参与比对
  const original = styleFiles.filter((f) => f.startsWith("styles/"));
  assert.ok(original.length >= 2, `应读到多个原站样式文件，实际 ${original.length}`);

  const parts = await Promise.all(original.map((f) => readFile(`app/${f}`, "utf8")));
  const expected = cssUnits(await readFile(FIXTURES.css, "utf8"));
  const actual = cssUnits(parts.join("\n"));

  assert.equal(actual.length, expected.length, "规则条数与原件不一致");
  const missing = expected.filter((rule) => !actual.includes(rule));
  const extra = actual.filter((rule) => !expected.includes(rule));
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    `样式与原件不一致：${original.join(" → ")}`,
  );
  // 集合相同之外还要求顺序相同：同权重选择器的层叠顺序不能被拆分打乱
  assert.deepEqual(actual, expected, "规则内容相同但顺序与原站不一致");
});

test("样式：responsive 必须排在最后，否则断点会被同权重规则盖掉", async () => {
  const styleFiles = readStyleImports(await readLayout());
  assert.equal(styleFiles.at(-2), "styles/responsive.css");
});

test(
  "DOM：构建产物与原件 body 的结构、class、文案完全一致",
  { skip: !existsSync(BUILD_HTML) },
  async () => {
    const expected = tokenizeBody(await readHomeBaseline(BASE_PATH), { basePath: BASE_PATH });
    const actual = tokenizeBody(await readFile(BUILD_HTML, "utf8"), { basePath: BASE_PATH });

    if (expected.length !== actual.length || expected.some((t, i) => t !== actual[i])) {
      const { changes } = diffTokens(expected, actual, 20);
      const detail = changes
        .map((c) => `${c.kind === "missing" ? "缺少" : "多出"} ${c.text.slice(0, 120)}`)
        .join("\n");
      assert.fail(`DOM 与原件不一致（${expected.length} vs ${actual.length} token）\n${detail}`);
    }
  },
);

test("图标：app/icon.svg 与原站内联 data URI 一致", async () => {
  const html = await readFile(FIXTURES.html, "utf8");
  const encoded = html.match(/rel="icon" href="data:image\/svg\+xml;base64,([^"]+)"/)?.[1];
  assert.ok(encoded, "原件里没找到 favicon data URI");

  const expected = Buffer.from(encoded, "base64").toString("utf8");
  assert.equal(await readFile("app/icon.svg", "utf8"), expected);
});

test("logo：public/assets 下的两枚 SVG 与原站内联 SVG 一致", async () => {
  const html = await readFile(FIXTURES.html, "utf8");
  const inlined = [...html.matchAll(/<img src="data:image\/svg\+xml;base64,([^"]+)"/g)].map((m) =>
    Buffer.from(m[1], "base64").toString("utf8"),
  );
  assert.equal(inlined.length, 2, "原件里应有品牌与页脚两枚 logo");

  for (const [index, file] of [
    "public/assets/ratus-lockup.svg",
    "public/assets/ratus-logotype.svg",
  ].entries()) {
    const actual = await readFile(file, "utf8");
    // 内联 SVG 带换行与缩进，抽出 path 的 d 属性比对即可
    const d = (svg) => [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(d(actual), d(inlined[index]), `${file} 与原站 logo 路径不一致`);
  }
});
