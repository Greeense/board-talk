// 카드 뽑기 팝업: 미션칸·벌칙칸에 도착하면 뜬다. X로 닫으면 보드 아래에 "미션카드 뽑기" 버튼이 남는다.
import { html } from '../lib.js';
import { KINDS, kindVars, chipStyle } from './kinds.js';

export function CardDrawPopup({ kind, person, onDraw, onClose }) {
  const k = KINDS[kind];
  return html`
    <div className="overlay">
      <div className="dialog draw-dialog" role="dialog" aria-label=${k.name + ' 카드 뽑기'} style=${kindVars(kind)}>
        <button type="button" className="dialog-close" aria-label="닫기" onClick=${onClose}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18"></path>
          </svg>
        </button>
        <span className="chip" style=${chipStyle(kind)}>${k.name} 카드 뽑기</span>
        <span className="card-fan" aria-hidden="true">
          ${[-14, 0, 14].map((r) => html`<i key=${r} style=${{ transform: 'rotate(' + r + 'deg)' }}></i>`)}
        </span>
        <h2 className="draw-title">${person.name}님<br />${k.name}카드를 뽑아주세요!</h2>
        <button type="button" className="btn btn-kind draw-button" onClick=${onDraw}>뽑기</button>
      </div>
    </div>
  `;
}
