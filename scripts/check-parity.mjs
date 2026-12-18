#!/usr/bin/env node
// 保真度校验 CLI：拿运行中的站点或构建产物去比 test/fixtures 里的原件。
//   node scripts/check-parity.mjs                       # 比构建产物 .next/server/app/index.html
//   node scripts/check-parity.mjs http://127.0.0.1:3000 # 比运行中的容器
// 退出码非 0 表示有偏差，CI 和冒烟都靠它卡门。

import { readFile } from "node:fs/promises";
import {
  FIXTURES,
  cssUnits,
  diffTokens,
  readSource,
  readStyleImports,
  tokenizeBody,
} from "./lib/parity.mjs";

const target = process.argv[2] ?? ".next/server/app/index.html";

const layout = await readFile("app/layout.jsx", "utf8");
// site.css 是复刻补充的基线，不属于原站样式表，不参与比对
const styleFiles = readStyleImports(layout).filter((f) => f.startsWith("styles/"));
if (styleFiles.length === 0) {
  console.error("✗ 没从 app/layout.jsx 里读到任何 ./styles/*.css import");
  process.exit(1);
}

const actualCss = (await Promise.all(styleFiles.map((f) => readFile(`app/${f}`, "utf8")))).join(
  "\n",
);
const expectedCss = await readFile(FIXTURES.css, "utf8");

let failures = 0;
const fail = (message) => {
  failures += 1;
  console.error(`✗ ${message}`);
};

console.log(`→ 样式：${styleFiles.length} 个文件按 layout import 顺序拼接`);
const expectedUnits = cssUnits(expectedCss);
const actualUnits = cssUnits(actualCss);
if (
  actualUnits.length === expectedUnits.length &&
  actualUnits.every((u, i) => u === expectedUnits[i])
) {
  console.log(
    `  ✓ ${expectedUnits.length} 条规则与 fixtures 逐字相同（${styleFiles.join(" → ")}）`,
  );
} else {
  const missing = expectedUnits.filter((rule) => !actualUnits.includes(rule));
  const extra = actualUnits.filter((rule) => !expectedUnits.includes(rule));
  fail(`样式与原件不一致（丢失 ${missing.length} 条 / 新增 ${extra.length} 条）`);
  missing.slice(0, 5).forEach((rule) => console.error(`    丢失：${rule.trim().slice(0, 160)}`));
  extra.slice(0, 5).forEach((rule) => console.error(`    新增：${rule.trim().slice(0, 160)}`));
}

console.log(`→ DOM：${target}`);
const expectedHtml = await readFile(FIXTURES.html, "utf8");
const actualHtml = await readSource(target);
// 子路径部署时首页链接是 /channel/xxx，需告知校验器才能视为等价
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
const expected = tokenizeBody(expectedHtml, { basePath });
const actual = tokenizeBody(actualHtml, { basePath });

if (expected.length === actual.length && expected.every((t, i) => t === actual[i])) {
  console.log(`  ✓ ${expected.length} 个 token 与原件完全一致`);
} else {
  const { changes, dropped } = diffTokens(expected, actual);
  fail(`DOM 与原件不一致（原件 ${expected.length} token / 实际 ${actual.length} token）`);
  for (const change of changes.slice(0, 20)) {
    console.error(
      `    ${change.kind === "missing" ? "缺少" : "多出"}：${change.text.slice(0, 160)}`,
    );
  }
  if (dropped > 0) console.error(`    …… 另有 ${dropped} 处差异未列出`);
}

if (failures > 0) {
  console.error(`\n✗ 保真度校验未通过（${failures} 项）`);
  process.exit(1);
}
console.log("\n✓ 保真度校验通过");
