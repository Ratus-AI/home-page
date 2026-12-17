import { GallerySheet, ReadingWindow, StoryWindow } from "./ExampleVisuals";

const EXAMPLES = [
  {
    artClass: "article-art",
    label: "文章创作概念图：橙色画面中，一页标题为把零散写成篇的文章与蓝色灵感笔记标签。",
    visual: (
      <>
        <StoryWindow />
        <span className="floating-note">灵感笔记</span>
      </>
    ),
    kind: "写文章",
    title: "让灵感，有下文。",
    description: "把随手记下的片段，整理成一篇想分享的文章。",
  },
  {
    artClass: "gallery-art",
    label: "图集创作概念图：蓝色画面中，将看见主题的文字海报和波形图案编排成一组图集。",
    visual: <GallerySheet />,
    kind: "做图集",
    title: "把你的视角，放大。",
    description: "选一些图片，配一段文字，串起你想表达的东西。",
  },
  {
    artClass: "app-art",
    label: "小应用创作概念图：浅绿色画面中的阅读清单，展示想读、在读、已读和两本示例书。",
    visual: <ReadingWindow />,
    kind: "做小应用",
    title: "小念头，也能派上用场。",
    description: "从一份书单开始，做一个合自己心意的小工具。",
  },
];

export default function Examples() {
  return (
    <section className="examples" id="examples" aria-labelledby="examples-heading">
      <div className="wrap">
        <div className="section-top">
          <div>
            <p className="eyebrow">从这些事开始</p>
            <h2 id="examples-heading">
              想法不必一样，
              <br />
              作品也是。
            </h2>
          </div>
          <span className="sample-label">以下为创作场景示意</span>
        </div>
        <div className="example-grid">
          {EXAMPLES.map((example) => (
            <article className="example-card" key={example.kind}>
              <div
                className={`example-art ${example.artClass}`}
                role="img"
                aria-label={example.label}
              >
                {example.visual}
              </div>
              <div className="example-copy">
                <span className="kind">{example.kind}</span>
                <h3>{example.title}</h3>
                <p>{example.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
