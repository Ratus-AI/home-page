import { asset, HOME_HREF } from "@/lib/asset";

export default function SiteHeader() {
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
        <a href="#examples">能做什么</a>
        <a href="#channel">如何创作</a>
        <span className="status">正在开发中</span>
      </nav>
    </header>
  );
}
