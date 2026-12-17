// 효과 팝업: 앞으로 가기와 쉬는 차례를 잠깐 보여 주고 저절로 닫힌다. (벌칙은 PenaltyPopup)
import { html } from '../lib.js';
import { KINDS, chipStyle } from './kinds.js';

export const cellName = (n, goal) => (n === 0 ? '출발' : n === goal ? '골' : n + '번 칸');

// 앞으로칸의 효과(game.js의 effect)를 화면에 쓸 글로 바꾼다
export const forwardNotice = ({ value, from, to }, person, goal) => ({
  tone: 'forward',
  title: value + '칸 앞으로!',
  sub: person.name + '님 ' + cellName(from, goal) + ' → ' + cellName(to, goal),
});

export const restingNotice = (person, left) => ({
  tone: 'resting',
  title: person.name + '님은 쉬는 중',
  sub: left > 0 ? '앞으로 ' + left + '번 더 쉬어요' : '다음 차례부터 다시 굴려요',
});

export function EffectPopup({ notice }) {
  const { tone, title, sub } = notice;
  return html`
    <div className="overlay is-light">
      <div className="dialog effect-dialog" role="status" aria-label=${KINDS[tone].name}>
        <span className="chip" style=${chipStyle(tone)}>${KINDS[tone].name}</span>
        <h2 className="effect-title">${title}</h2>
        <p className="effect-sub">${sub}</p>
      </div>
    </div>
  `;
}
