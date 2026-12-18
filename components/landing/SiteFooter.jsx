import { asset, HOME_HREF } from "@/lib/asset";

export default function SiteFooter() {
  return (
    <footer className="footer wrap">
      <a className="footer-name" href={HOME_HREF} aria-label="回到首页">
        <img
          src={asset("/assets/ratus-logotype.svg")}
          alt="Ratus"
          width={68}
          height={18}
        />
      </a>
      <span>把想法做出来，把积累留下来。</span>
      <span>
        © 2026 Ratus · ratus.cn ·{" "}
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer noopener">
          沪ICP备2026070179号
        </a>
      </span>
    </footer>
  );
}
