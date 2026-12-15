// 효과 팝업: 앞으로·뒤로·쉬기·쉬는 차례는 잠깐 보여 주고 저절로 닫힌다. 행동 벌칙만 "완료"를 눌러 닫는다.
import { html } from '../lib.js';
import { Medal } from './TurnList.js';
import { KINDS, chipStyle, whoText } from './kinds.js';

const cellName = (n, goal) => (n === 0 ? '출발' : n === goal ? '골' : n + '번 칸');

// game.js의 effect를 화면에 쓸 글로 바꾼다
export function effectNotice({ effect, card, doer, goal }) {
  const { kind, value, from, to } = effect;
  const named = kind !== 'forward' && card?.target ? doer : null;
  const move = from === to ? doer.name + '님은 ' + cellName(from, goal) + '이라 그대로예요' : doer.name + '님 ' + cellName(from, goal) + ' → ' + cellName(to, goal);
  if (kind === 'forward') return { tone: 'forward', title: value + '칸 앞으로!', sub: move };
  if (kind === 'back') return { tone: 'penalty', title: value + '칸 뒤로!', sub: move, named };
  if (kind === 'rest') return { tone: 'penalty', title: value + '턴 쉬기', sub: doer.name + '님은 차례를 ' + value + '번 쉬어요', named };
  return { tone: 'penalty', title: card.text, sub: doer.name + '님이 하고 나면 완료를 눌러요', named, act: true };
}

export const restingNotice = (person, left) => ({
  tone: 'resting',
  title: person.name + '님은 쉬는 중',
  sub: left > 0 ? '앞으로 ' + left + '번 더 쉬어요' : '다음 차례부터 다시 굴려요',
});

export function EffectPopup({ notice, onDone }) {
  const { tone, title, sub, named, act } = notice;
  return html`
    <div className=${'overlay' + (act ? '' : ' is-light')}>
      <div className="dialog effect-dialog" role=${act ? 'dialog' : 'status'} aria-label=${KINDS[tone].name}>
        <span className="chip" style=${chipStyle(tone)}>${KINDS[tone].name}</span>
        ${named && html`<span className="named"><${Medal} person=${named} size=${72} />${whoText(named)}</span>`}
        <h2 className=${'effect-title' + (act ? ' is-long' : '')}>${title}</h2>
        <p className="effect-sub">${sub}</p>
        ${act && html`<button type="button" className="btn btn-red effect-done" onClick=${onDone}>완료</button>`}
      </div>
    </div>
  `;
}
