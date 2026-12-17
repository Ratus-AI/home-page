// 三张示例卡里的画面部分。纯 CSS + 内联 SVG，不用图片。
export function StoryWindow() {
  return (
    <div className="story-window">
      <div className="window-top">
        <span>随想</span>
        <span className="window-dots">···</span>
      </div>
      <div className="story-body">
        <span className="small-label">从一句话开始</span>
        <p>
          把零散，
          <br />
          写成篇。
        </p>
        <div className="story-lines">
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}

export function GallerySheet() {
  return (
    <div className="gallery-sheet">
      <div className="gallery-prints">
        <div className="type-print">
          <span>看</span>
          <span>见</span>
          <span className="print-dot" />
        </div>
        <div className="wave-print">
          <svg viewBox="0 0 130 210" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-35-20C-35 30 100 35 100 85S-15 140-15 195s130 50 130 100" />
            <path d="M-10-30C-10 20 125 25 125 75S10 130 10 185s130 50 130 100" />
            <path d="M15-40C15 10 150 15 150 65S35 120 35 175s130 50 130 100" />
          </svg>
        </div>
      </div>
      <div className="gallery-caption">
        <span>日常的另一面</span>
        <span>主题图集</span>
      </div>
    </div>
  );
}

export function ReadingWindow() {
  return (
    <div className="reading-window">
      <div className="reading-title">
        <span>我的阅读清单</span>
        <span className="window-dots">···</span>
      </div>
      <div className="reading-tabs">
        <span>想读</span>
        <span className="selected">在读</span>
        <span>已读</span>
      </div>
      <div className="reading-row">
        <span className="book-cover cover-one">
          山<br />
          野
        </span>
        <div>
          <strong>山野来信</strong>
          <span>留一点时间，慢慢读。</span>
        </div>
        <span className="reading-mark">在读</span>
      </div>
      <div className="reading-row">
        <span className="book-cover cover-two">
          沿<br />
          途
        </span>
        <div>
          <strong>沿途风景</strong>
          <span>记下喜欢的句子。</span>
        </div>
        <span className="reading-mark">在读</span>
      </div>
      <div className="reading-footer">下一本，读什么？</div>
    </div>
  );
}
