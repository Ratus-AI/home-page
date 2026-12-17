// 首屏右侧的四块拼贴：笔记、文章、画面、清单。
export default function CreativeBoard() {
  return (
    <div className="creative-board" aria-hidden="true">
      <div className="board-note">
        <span className="small-label">从一个想法开始</span>
        <p>
          “把这些灵感，
          <br />
          做成点什么。”
        </p>
        <span className="note-cursor" />
      </div>

      <div className="board-article">
        <span className="small-label">灵感笔记</span>
        <p>
          想到的，
          <br />
          都算数。
        </p>
        <div className="board-lines">
          <i />
          <i />
          <i />
        </div>
        <span className="board-article-end">让想法慢慢成形</span>
      </div>

      <div className="board-picture">
        <span className="small-label">换个角度</span>
        <p>
          看
          <br />
          见
        </p>
        <div className="orbit" />
      </div>

      <div className="board-tool">
        <span className="small-label">我的阅读清单</span>
        <div>
          <span className="check-square checked" />
          <span>读完一本好书</span>
        </div>
        <div>
          <span className="check-square" />
          <span>记下一个新想法</span>
        </div>
      </div>
    </div>
  );
}
