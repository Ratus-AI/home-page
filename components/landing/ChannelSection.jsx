const STEPS = [
  {
    markClass: "material-mark",
    mark: (
      <>
        <i />
        <i />
      </>
    ),
    title: "把资料放在一起",
    description: "笔记、图片和数据留在频道里，成为下一次创作的起点。",
  },
  {
    markClass: "edit-mark",
    mark: <i />,
    title: "和智能助手一起改",
    description: "说出想法，查看结果，再继续调整。作品可以一版版完善。",
  },
  {
    markClass: "publish-mark",
    mark: <i />,
    title: "先预览，再发布",
    description: "满意后再把作品分享出去。准备新版本时，读者仍能看到已发布的版本。",
  },
];

export default function ChannelSection() {
  return (
    <section className="channel-section wrap" id="channel" aria-labelledby="channel-heading">
      <div className="channel-intro">
        <p className="eyebrow">资料、过程和作品，都在你的频道里</p>
        <h2 id="channel-heading">
          一次开始，
          <br />
          接着做下去。
        </h2>
        <p>
          频道是你围绕一个主题创作的地方。
          <br />
          留下资料，也留下每一次成果。
        </p>
      </div>
      <div className="steps">
        {STEPS.map((step) => (
          <article key={step.title}>
            <div className={`step-mark ${step.markClass}`} aria-hidden="true">
              {step.mark}
            </div>
            <div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
