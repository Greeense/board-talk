// 미션 화면: 왼쪽에 뽑은 카드, 오른쪽에 할 일.
//   시작 전(endsAt이 null): "미션 시작"과 "다시 뽑기"
//   하는 중: 60초 카운트다운. 남은 초는 "끝나는 시각"(endsAt)에서 계산한다.
//   끝난 뒤: "미션 종료"를 눌러야 닫히고 다음 사람 차례로 넘어간다.
import { html, useState, useEffect } from '../lib.js';
import { CardStage } from './CardStage.js';

const RING = 2 * Math.PI * 88;

export function MissionPopup({ card, people, doer, endsAt, seconds, onStart, onRedraw, onEnd }) {
  const [now, setNow] = useState(() => Date.now());
  const ready = endsAt === null;
  const over = !ready && now >= endsAt;

  useEffect(() => {
    if (ready || over) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [ready, over]);

  // 시작을 누른 순간에는 now가 조금 옛날이라 60초를 넘을 수 있다
  const left = ready ? seconds : Math.min(seconds, Math.max(0, Math.ceil((endsAt - now) / 1000)));

  return html`
    <${CardStage} kind="mission" card=${card} people=${people} doer=${doer} medal=${ready ? 150 : 84}>
      ${ready
        ? html`
            <p className="stage-talk">준비되면 시작해요. 미션 시간은 ${seconds === 60 ? '1분이에요' : seconds + '초예요'}.</p>
            <button type="button" className="btn btn-red stage-btn" onClick=${onStart}>미션 시작</button>
            <button type="button" className="btn btn-white stage-btn" onClick=${onRedraw}>다시 뽑기</button>
          `
        : html`
            <div className=${'mission-timer' + (over ? ' is-over' : '')}>
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle cx="100" cy="100" r="88" fill="none" strokeWidth="14"></circle>
                <circle
                  cx="100" cy="100" r="88" fill="none" strokeWidth="14" strokeLinecap="round"
                  strokeDasharray=${RING} strokeDashoffset=${RING * (1 - left / seconds)} transform="rotate(-90 100 100)"
                ></circle>
              </svg>
              <span className="mission-left" role="timer">${over ? html`<b>끝!</b>` : html`<b>${left}</b><small>초 남음</small>`}</span>
            </div>
            <div className="mission-foot">
              ${over
                ? html`<button type="button" className="btn btn-red stage-btn" onClick=${onEnd}>미션 종료</button>`
                : html`<p className="stage-talk">시간이 다 되면 "미션 종료" 버튼이 나와요.</p>`}
            </div>
          `}
    </${CardStage}>
  `;
}
