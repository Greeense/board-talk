// 벌칙 화면: 왼쪽에 뽑은 카드, 오른쪽에 카드에 없는 것(어디로 가는지 등)과 버튼 하나. 버튼을 눌러야 닫힌다.
//   뒤로: "말 옮기기"를 누르면 말이 뒤로 간다 · 쉬기: "확인" · 행동 벌칙: 하고 나서 "벌칙 완료"
import { html } from '../lib.js';
import { CardStage } from './CardStage.js';
import { cellName } from './EffectPopup.js';

// game.js의 effect를 화면에 쓸 글로 바꾼다
function words({ kind, value, from, to }, goal) {
  if (kind === 'rest') return { talk: '차례가 와도 ' + value + '번은 쉬어요.', button: '확인' };
  if (kind === 'act') return { talk: '카드에 적힌 벌칙을 하고 나서 눌러요.', button: '벌칙 완료' };
  if (from === to) return { talk: cellName(from, goal) + '이라 그대로 있어요.', button: '확인' };
  return { title: cellName(from, goal) + ' → ' + cellName(to, goal), button: '말 옮기기' };
}

export function PenaltyPopup({ card, people, doer, effect, goal, onDone }) {
  const { title, talk, button } = words(effect, goal);
  return html`
    <${CardStage} kind="penalty" card=${card} people=${people} doer=${doer}>
      ${title ? html`<h2 className="stage-title">${title}</h2>` : html`<p className="stage-talk">${talk}</p>`}
      <button type="button" className="btn btn-red stage-btn" onClick=${onDone}>${button}</button>
    </${CardStage}>
  `;
}
