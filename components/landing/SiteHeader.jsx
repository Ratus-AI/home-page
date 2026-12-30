import Link from "next/link";
import { asset, HOME_HREF } from "@/lib/asset";

export default function SiteHeader({ isAbout = false }) {
  return (
    <header className="header wrap">
      <a className="brand" href={HOME_HREF} aria-label="Ratus 首页">
        <img
          src={asset("/assets/ratus-lockup.svg")}
          alt="Ratus"
          width={120}
          height={30}
        />
      </a>
      <nav aria-label="主导航">
        <Link href="/about" aria-current={isAbout ? "page" : undefined}>
          关于我们
        </Link>
        <span className="status">正在开发中</span>
      </nav>
    </header>
  );
}
