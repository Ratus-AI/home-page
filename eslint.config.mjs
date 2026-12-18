import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  {
    ignores: [".next/**", "node_modules/**", "out/**", "test/fixtures/**"],
  },
  ...compat.extends("next/core-web-vitals"),
  {
    // flat config 默认只匹配 .js/.mjs/.cjs，不声明的话 .jsx 会被静默跳过
    files: ["**/*.{js,jsx,mjs}"],
    rules: {
      // 复刻页面的 class 名来自原站样式表，不是 CSS Modules，不适用 next 的样式规则
      "react/no-unknown-property": "off",
      // logo 是宽高固定的内联尺寸 SVG；换 next/image 会拉入 sharp 并改动
      // width/height 属性，直接破坏 DOM 与原件的一致性。
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;
