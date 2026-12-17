// 카드를 뽑은 뒤의 화면 틀: 왼쪽에 뽑은 카드, 오른쪽에 하는 사람과 버튼(children).
// 미션 화면(MissionPopup)과 벌칙 화면(PenaltyPopup)이 같이 쓴다.
import { html } from '../lib.js';
import { Medal } from './TurnList.js';
import { CardFace } from './CardFace.js';
import { KINDS } from './kinds.js';

export function CardStage({ kind, card, people, doer, medal = 150, children }) {
  return html`
    <div className="overlay card-stage" role="dialog" aria-label=${KINDS[kind].name}>
      <div className="stage-card"><${CardFace} kind=${kind} card=${card} people=${people} /></div>
      <div className="stage-side">
        <span className="stage-who"><${Medal} person=${doer} size=${medal} /><b>${doer.name}님</b></span>
        ${children}
      </div>
    </div>
  `;
}
