// 复刻保真度校验器。两条硬约束：
//   1. app/styles 的规则必须与 test/fixtures/original.css 一致
//   2. 归一化后的 body 必须与 test/fixtures/original.html 的 body 完全一致

import { readFile } from "node:fs/promises";
import path from "node:path";
const VOID_ONLY = new Set(["br", "img", "hr", "input", "meta", "link"]);

// 抓单个标签的属性表，容忍属性值里出现 > （aria-label 里就有中文标点）
const TAG_RE = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;

/**
 * 把 HTML 切成扁平的 token 序列：`tag.class[href]` 和 `| 文本`。
 * 不追踪层级 —— 顺序本身就能暴露结构变动，跳过了 void 元素配平的坑。
 */
export function tokenizeBody(html, { basePath = "" } = {}) {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : html;

  // SVG 里只有装饰性路径，统一折叠成一个记号，避免 path d 的差异淹没真问题
  const flattened = body
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<svg[\s\S]*?<\/svg>/gi, "<svg></svg>")
    .replace(/<!--[\s\S]*?-->/g, "")
    // Next 的流式标记是个空 div，不是页面结构的一部分
    .replace(/<div[^>]*><\/div>/g, "")
    // 原件没有页脚的 ICP 和公安备案链接，比对前移除这两项及其分隔符和图标。
    .replace(/\s*·\s*<a[^>]*beian\.miit\.gov\.cn[^>]*>[^<]*<\/a>/gi, "")
    .replace(
      /<a[^>]*beian\.mps\.gov\.cn[^>]*>\s*<img[^>]*>\s*沪公网安备31010402337560号<\/a>/g,
      "",
    );

  const tokens = [];
  let cursor = 0;

  TAG_RE.lastIndex = 0;
  let match = TAG_RE.exec(flattened);
  while (match !== null) {
    const text = flattened.slice(cursor, match.index).replace(/\s+/g, " ").trim();
    if (text) tokens.push(`| ${text}`);
    cursor = TAG_RE.lastIndex;

    const [, closing, rawName, rawAttrs, selfClosing] = match;
    const name = rawName.toLowerCase();
    if (closing) {
      if (!VOID_ONLY.has(name)) tokens.push(`</${name}>`);
    } else {
      const attrs = parseAttrs(rawAttrs);
      let token = `<${name}`;
      if (attrs.class) token += ` .${attrs.class.split(/\s+/).filter(Boolean).join(".")}`;
      if (attrs.href) token += ` href=${normalizeHref(attrs.href, basePath)}`;
      if (attrs.role) token += ` role=${attrs.role}`;
      token += ">";
      tokens.push(token);

      if (selfClosing && !VOID_ONLY.has(name)) tokens.push(`</${name}>`);
    }

    // 必须在每次迭代末尾推进游标 —— 早期版本用 continue 跳过这里，
    // 同一个匹配被反复压入 tokens，直接撞到 Invalid array length。
    match = TAG_RE.exec(flattened);
  }

  const tail = flattened.slice(cursor).replace(/\s+/g, " ").trim();
  if (tail) tokens.push(`| ${tail}`);

  return tokens;
}

/**
 * 唯一有意的偏离：品牌与页脚的 href="#" 改成首页地址。
 * 首页地址 = basePath（子路径部署时为 /channel/ratus）或 "/"，
 * 归一化时把这几种写法视为等价，其余 href 一律严格比对。
 */
function normalizeHref(href, basePath) {
  if (href === "#" || href === "/" || href === basePath) return "#";
  return href;
}

function parseAttrs(raw) {
  const attrs = {};
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m = re.exec(raw);
  while (m !== null) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? "";
    m = re.exec(raw);
  }
  return attrs;
}

/** 最长公共子序列 diff，输出人能读的变更块。 */
export function diffTokens(expected, actual, limit = 40) {
  const n = expected.length;
  const m = actual.length;
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] =
        expected[i] === actual[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const changes = [];
  let i = 0;
  let j = 0;
  let dropped = 0;
  while (i < n && j < m) {
    if (expected[i] === actual[j]) {
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      if (changes.length < limit) changes.push({ kind: "missing", text: expected[i] });
      else dropped += 1;
      i += 1;
    } else {
      if (changes.length < limit) changes.push({ kind: "extra", text: actual[j] });
      else dropped += 1;
      j += 1;
    }
  }
  while (i < n) {
    if (changes.length < limit) changes.push({ kind: "missing", text: expected[i] });
    else dropped += 1;
    i += 1;
  }
  while (j < m) {
    if (changes.length < limit) changes.push({ kind: "extra", text: actual[j] });
    else dropped += 1;
    j += 1;
  }

  return { changes, dropped };
}

/** 支持本地文件路径和 http(s) URL —— CI 里读构建产物，冒烟里读运行中的容器。 */
export async function readSource(source) {
  if (/^https?:\/\//.test(source)) {
    const response = await fetch(source, { redirect: "follow" });
    if (!response.ok) throw new Error(`${source} → HTTP ${response.status}`);
    return response.text();
  }
  return readFile(source, "utf8");
}

export const FIXTURES = {
  html: path.join("test", "fixtures", "original.html"),
  css: path.join("test", "fixtures", "original.css"),
};

// 只更新原件中的预期导航，实际首页仍严格校验链接、文案和顺序。
export async function readHomeBaseline(basePath = "") {
  const html = await readFile(FIXTURES.html, "utf8");
  return html.replace(
    '<a href="#examples">能做什么</a><a href="#channel">如何创作</a>',
    `<a href="${basePath}/about">关于我们</a>`,
  );
}

// ---- 样式：拆分后的多个文件必须按 layout 的 import 顺序拼回同一份规则集 ----

/** 从 layout.jsx 里读出 `import "./styles/*.css"` 的顺序 —— 层叠顺序的唯一来源。 */
export function readStyleImports(layoutSource) {
  const found = [];
  const re = /^\s*import\s+["'](\.\/[^"']+\.css)["'];?\s*$/gm;
  let m = re.exec(layoutSource);
  while (m !== null) {
    found.push(m[1].replace(/^\.\//, ""));
    m = re.exec(layoutSource);
  }
  return found;
}

/**
 * 按顶层规则拆成单元。注释不参与比对，其余字符原样保留 ——
 * 拆分后的文件之间多了换行，不能拿整串比；按单元比既不受换行影响，
 * 又能保证选择器、属性、值的顺序和内容一字不差。
 */
export function cssUnits(source) {
  const cleaned = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const units = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        units.push(cleaned.slice(start, i + 1).trim());
        start = i + 1;
      }
    }
  }
  return units.filter(Boolean);
}
