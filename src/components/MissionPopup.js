// 미션 팝업: 주제 문장을 가장 크게, 그 아래 60초 원형 타이머.
// 남은 초는 "끝나는 시각"(endsAt)에서 계산한다. 0초가 되면 저절로 닫히고 다음 사람 차례로 넘어간다.
import { html, useState, useEffect } from '../lib.js';
import { Medal } from './TurnList.js';
import { chipStyle, whoText } from './kinds.js';

const RING = 2 * Math.PI * 88;

export function MissionPopup({ card, cell, drawer, doer, endsAt, seconds, onEnd }) {
  const [now, setNow] = useState(() => Date.now());
  const over = now >= endsAt;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!over) return undefined;
    const timer = setTimeout(onEnd, 700); // 0을 잠깐 보여 주고 닫기
    return () => clearTimeout(timer);
  }, [over]);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const named = !!card.target;
  return html`
    <div className="overlay">
      <div className="dialog mission-dialog" role="dialog" aria-label="미션">
        <span className="chip" style=${chipStyle('mission')}>${cell}번 칸 · ${named ? drawer.name + '님이 뽑은 미션' : '미션'}</span>
        ${named && html`<span className="named"><${Medal} person=${doer} size=${72} />${whoText(doer)}</span>`}
        <p className="mission-talk">${doer.name}님이 ${seconds === 60 ? '1분' : seconds + '초'} 동안 미션을 해요</p>
        <h2 className="mission-topic">${card.text}</h2>
        <div className="mission-timer">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="88" fill="none" stroke="#E3E7EE" strokeWidth="14"></circle>
            <circle
              cx="100" cy="100" r="88" fill="none" stroke="#3B6FE0" strokeWidth="14" strokeLinecap="round"
              strokeDasharray=${RING} strokeDashoffset=${RING * (1 - left / seconds)} transform="rotate(-90 100 100)"
            ></circle>
          </svg>
          <span className="mission-left" role="timer"><b>${left}</b><small>초 남음</small></span>
        </div>
        <p className="mission-note">0초가 되면 저절로 닫히고 다음 사람 차례로 넘어가요.</p>
      </div>
    </div>
  `;
}
