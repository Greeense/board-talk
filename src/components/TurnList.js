// 왼쪽 순서 목록: 모두의 칸 번호를 늘 보여 준다 (말이 화면 밖에 있어도). 지금 차례는 강조.
import { html } from '../lib.js';

export function Medal({ person, size = 64 }) {
  const style = {
    width: size + 'px',
    height: size + 'px',
    background: person.photo ? 'center / cover no-repeat url(' + person.photo + ')' : person.color,
    borderColor: person.base,
    fontSize: Math.round(size * 0.46) + 'px',
  };
  return html`<span className="medal" style=${style}>${person.photo ? '' : person.initial}</span>`;
}

export function TurnList({ people, positions, currentId, goal }) {
  return html`
    <ol className="turn-list" aria-label="순서 목록">
      ${people.map((p) => {
        const cur = p.id === currentId;
        const at = positions[p.id];
        const where = at === 0 ? '출발' : at === goal ? '골인' : at + '번 칸';
        return html`
          <li key=${p.id} className=${'turn' + (cur ? ' is-current' : '')}>
            <span className="turn-num">${p.num}</span>
            <${Medal} person=${p} size=${60} />
            <span className="turn-text">
              <b>${p.name}</b>
              <small>${cur ? '지금 차례 · ' + where : where}</small>
            </span>
          </li>
        `;
      })}
    </ol>
  `;
}
