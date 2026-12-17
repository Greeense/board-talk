// 카드 설정 창 (방 만들기): 카드 30장을 "번호 | 카드 내용 | 지명" 표로 보여 준다. 지금은 보기만 한다.
// 여기서 본 지명 번호가 게임에서도 그대로 나온다 (game.js의 drawTargets, refitTargets).
import { html } from '../lib.js';
import { KINDS, kindVars } from './kinds.js';
import { CloseButton } from './icons.js';

export function CardSettings({ kind, cards, onClose }) {
  const half = Math.ceil(cards.length / 2);
  const title = KINDS[kind].name + '카드 설정';
  const table = (list) => html`
    <table className="cards-table">
      <thead>
        <tr><th>번호</th><th>카드 내용</th><th>지명</th></tr>
      </thead>
      <tbody>
        ${list.map((c) => html`<tr key=${c.id}><td>${c.id}</td><td>${c.text}</td><td>${c.target ? html`<b>${c.target}번</b>` : '-'}</td></tr>`)}
      </tbody>
    </table>
  `;
  return html`
    <div className="overlay">
      <div className="dialog cards-dialog" role="dialog" aria-label=${title} style=${kindVars(kind)}>
        <${CloseButton} onClick=${onClose} />
        <h2><i className="card-mark" aria-hidden="true"></i>${title}</h2>
        <p>카드 ${cards.length}장이에요. 지명 번호는 참가 인원 안에서 랜덤으로 정해졌어요. 지금은 보기만 할 수 있어요.</p>
        <div className="cards-tables">${table(cards.slice(0, half))}${table(cards.slice(half))}</div>
      </div>
    </div>
  `;
}
