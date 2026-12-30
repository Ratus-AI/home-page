import Link from "next/link";
import SiteFooter from "@/components/landing/SiteFooter";
import SiteHeader from "@/components/landing/SiteHeader";
import { asset } from "@/lib/asset";
import styles from "./about.module.css";

const title = "关于我们 — Ratus";
const description = "我们想让每个人都能动手做出心里的想法，也让每一次创作留下的积累，成为下一次的起点。";

export const metadata = {
  title,
  description,
  openGraph: { type: "website", locale: "zh_CN", siteName: "Ratus", title, description },
};

export default function AboutPage() {
  return (
    <>
      <a className="skip" href="#main">
        跳至主要内容
      </a>
      <SiteHeader isAbout />
      <main id="main" className={`wrap ${styles.page}`}>
        <article className={styles.letter}>
          <header>
            <p className="eyebrow">为什么做 Ratus</p>
            <h1>让创作更容易开始，<br />也更容易继续。</h1>
            <p className={styles.intro}>
              想写一篇文章，想把旅行照片编成一本图集，或者想给朋友做一份可以打勾的书单。我们都攒过一些这样的念头。
            </p>
          </header>

          <img
            className={styles.illustration}
            src={asset("/assets/reading-collage.svg")}
            alt=""
            width={800}
            height={284}
          />

          <section>
            <h2>从书单上的一个勾说起</h2>
            <p>
              假如是这份书单，选哪几本书，为什么推荐，你都想好了。你还想在每本书旁边放一个小方框，读完一本，就打一个勾。
            </p>
            <p>为了这个小小的勾，要先学会写代码吗？</p>
            <p>
              我们希望，在 Ratus 里，你把书名放进来，像刚才那样说说自己的想法，就能和智能助手一起做出第一版。试一试，改一改，直到它用起来顺手，也有了你的样子。
            </p>
          </section>

          <section>
            <h2>半年后，再翻开这份书单</h2>
            <p>
              你重读了其中一本书。翻到当初写下的推荐语，才发现，这次打动你的竟然是另一个人。
            </p>
            <p>把两次读书的感受放在一起，也许就是一篇文章的开头。</p>
            <p>
              这也是我们在 Ratus 里设计「频道」的原因。围绕一个你在意的话题，随手记下的句子、改过几次的草稿、分享给朋友的作品，都能留在一起。隔多久回来，你都可以从上次停下的地方接着做。
            </p>
          </section>

          <footer className={styles.signoff}>
            <p>把想法做出来，把积累留下来。</p>
            <p>Ratus 团队</p>
          </footer>
          <Link className={styles.back} href="/">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M16 9H2m6-6L2 9l6 6" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            回到首页
          </Link>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
