// 골인 화면: 누가 골에 먼저 도착하면 그 사람이 1등이고 게임이 바로 끝난다.
// 2등부터의 순위가 나오는 결과 화면은 3단계에서 만든다.
import { html } from '../lib.js';
import { Medal } from './TurnList.js';

export function GoalPopup({ person, onRestart }) {
  return html`
    <div className="overlay" role="dialog" aria-label="골인">
      <${Medal} person=${person} size=${150} />
      <h2 className="goal-title">${person.name}님 골인!</h2>
      <span className="goal-chip">1등 · 게임 끝</span>
      <button type="button" className="btn btn-red goal-again" onClick=${onRestart}>처음부터 다시</button>
    </div>
  `;
}
