import CreativeBoard from "./CreativeBoard";

export default function Hero() {
  return (
    <section className="hero wrap" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <p className="eyebrow">你的智能创作空间</p>
        <h1 id="hero-heading">
          把你的想法，
          <br />
          做出来。
        </h1>
        <p className="hero-description">
          和智能助手一起，把资料变成文章、图集和小应用。用频道保存每次积累，接着做，也能分享给别人。
        </p>
        <a className="button" href="#examples">
          看看能做什么
        </a>
      </div>
      <div className="hero-visual">
        <CreativeBoard />
        <p className="visual-caption">文章、图集、小应用。创作可以有很多种样子。</p>
      </div>
    </section>
  );
}
