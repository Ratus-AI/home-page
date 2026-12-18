// 原站样式按组件域拆成 8 个文件，import 顺序即层叠顺序，不能调换：
// responsive.css 里的断点必须排在所有组件规则之后，否则同权重下会被覆盖。
import "./styles/base.css";
import "./styles/header.css";
import "./styles/hero.css";
import "./styles/examples.css";
import "./styles/channel.css";
import "./styles/development.css";
import "./styles/footer.css";
import "./styles/responsive.css";
// 复刻补充的基线规则排在最后，避免被上方同名选择器盖掉。
import "./site.css";

export const metadata = {
  title: "Ratus — 把你的想法，做出来",
  description:
    "和智能助手一起，把资料变成文章、图集和小应用。用频道保存每次积累，接着做，也能分享给别人。Ratus 正在开发中。",
  applicationName: "Ratus",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: "Ratus",
    title: "Ratus — 把你的想法，做出来",
    description:
      "和智能助手一起，把资料变成文章、图集和小应用。资料、过程和作品，都在你的频道里。",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f7f4",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
