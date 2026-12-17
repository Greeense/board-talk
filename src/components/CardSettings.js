// 미션카드 설정 창 (방 만들기): 카드를 "번호 | 카드 내용 | 지명" 표로 보여 준다. 이야기 카드와 행동 카드는 나눠서 보여 준다.
// 줄을 누르면 카드 한 장의 글과 지명을 고친다(CardEditor).
// 고친 글은 카드의 custom, 고른 지명은 pick에 들어가고, 방을 만들 때 그 방의 카드가 된다 (game.js의 cardText, cardTarget).
// 여기서 본 지명 번호가 게임에서도 그대로 나온다 (game.js의 drawTargets, refitTargets).
import { html, useState } from '../lib.js';
import { CARD_TEXT_MAX, cardTarget, cardText } from '../game/game.js';
import { CardFace } from './CardFace.js';
import { CloseButton, NextIcon, PencilIcon, PrevIcon } from './icons.js';

const GROUPS = [['이야기', false], ['행동', true]]; // [이름, 카드의 act]
const isChanged = (card) => cardText(card) !== card.text || cardTarget(card) !== card.target;

// people: 참가자 [{ num, name }] (지명할 사람). onEdit(id, 바뀐 부분)
export function CardSettings({ cards, people, onEdit, onClose }) {
  const [act, setAct] = useState(false); // 보고 있는 묶음: 이야기(false) | 행동(true)
  const [editing, setEditing] = useState(null); // 고치는 중인 카드가 몇 번째인지 (목록을 보는 중이면 null)
  const changed = cards.filter(isChanged).length;

  if (editing !== null) {
    const move = (step) => setEditing((editing + step + cards.length) % cards.length);
    return html`<${CardEditor}
      key=${cards[editing].id}
      card=${cards[editing]}
      people=${people}
      onChange=${(part) => onEdit(cards[editing].id, part)}
      onPrev=${() => move(-1)}
      onNext=${() => move(1)}
      onClose=${() => {
        setAct(!!cards[editing].act); // 마지막으로 고친 카드가 있는 묶음으로 돌아간다
        setEditing(null);
      }}
    />`;
  }

  const groupOf = (which) => cards.filter((c) => !!c.act === which);
  const shown = groupOf(act);
  const half = Math.ceil(shown.length / 2);
  const row = (c) => html`
    <tr key=${c.id} className=${isChanged(c) ? 'is-changed' : ''} onClick=${() => setEditing(cards.indexOf(c))}>
      <td>${c.id}</td>
      <td><button type="button" aria-label=${c.id + '번 카드 고치기: ' + cardText(c)}><span>${cardText(c)}</span><${PencilIcon} size=${28} /></button></td>
      <td>${cardTarget(c) ? html`<b>${cardTarget(c)}번</b>` : '-'}</td>
    </tr>
  `;
  const table = (list) => html`
    <table className="cards-table">
      <thead>
        <tr><th>번호</th><th>카드 내용</th><th>지명</th></tr>
      </thead>
      <tbody>${list.map(row)}</tbody>
    </table>
  `;
  return html`
    <div className="overlay">
      <div className="dialog cards-dialog" role="dialog" aria-label="미션카드 설정">
        <${CloseButton} onClick=${onClose} />
        <h2><i className="card-mark" aria-hidden="true"></i>미션카드 설정</h2>
        <div className="cards-bar">
          <div className="cards-tabs" role="group" aria-label="카드 묶음">
            ${GROUPS.map(
              ([name, which]) => html`
                <button key=${name} type="button" className=${which === act ? 'is-on' : ''} aria-pressed=${which === act} onClick=${() => setAct(which)}>
                  ${name} ${groupOf(which).length}장
                </button>
              `,
            )}
          </div>
          <p>
            ${changed ? html`<b>${changed}장을 바꿨어요.</b>` : '줄을 누르면 카드 내용과 지명을 바꿀 수 있어요.'}
            ${' '}바꾼 카드는 이 방에서만 나와요.
          </p>
        </div>
        <div className="cards-tables">${table(shown.slice(0, half))}${table(shown.slice(half))}</div>
      </div>
    </div>
  `;
}

// 카드 한 장 고치기: 왼쪽은 게임에 나올 카드 모습, 오른쪽은 글 쓰는 칸과 지명할 사람. 고치는 대로 바로 바뀐다.
// 엔터를 치면 다음 카드로 넘어가서 여러 장을 이어서 쓸 수 있다.
function CardEditor({ card, people, onChange, onPrev, onNext, onClose }) {
  const target = cardTarget(card);
  const name = '미션카드 ' + card.id + '번';
  const submit = (e) => {
    e.preventDefault();
    onNext();
  };
  return html`
    <div className="overlay">
      <form className="dialog card-editor" role="dialog" aria-label=${name + ' 고치기'} onSubmit=${submit}>
        <${CardFace} card=${{ ...card, text: cardText(card), target }} people=${people} />
        <div className="editor-side">
          <h2>${name}</h2>
          <input
            className="field"
            type="text"
            autoComplete="off"
            autoFocus
            maxLength=${CARD_TEXT_MAX}
            aria-label="카드 내용"
            placeholder=${card.text}
            value=${card.custom ?? ''}
            onChange=${(e) => onChange({ custom: e.target.value })}
          />
          <p>${CARD_TEXT_MAX}글자까지 쓸 수 있어요. 비우면 원래 글이 나와요.</p>
          <div className="editor-target" role="group" aria-label="지명">
            <b>지명</b>
            ${[{ num: 0 }, ...people].map(
              ({ num }) => html`
                <button key=${num} type="button" className=${num === (target ?? 0) ? 'is-on' : ''} aria-pressed=${num === (target ?? 0)} onClick=${() => onChange({ pick: num })}>
                  ${num ? num + '번' : '없음'}
                </button>
              `,
            )}
          </div>
          <div className="editor-row">
            <button type="button" className="btn btn-white" aria-label="이전 카드" onClick=${onPrev}><${PrevIcon} size=${64} /></button>
            <button type="button" className="btn btn-white editor-reset" disabled=${!card.custom && card.pick === undefined} onClick=${() => onChange({ custom: '', pick: undefined })}>원래대로</button>
            <button type="submit" className="btn btn-white" aria-label="다음 카드"><${NextIcon} size=${64} /></button>
          </div>
          <button type="button" className="btn btn-red editor-done" onClick=${onClose}>완료</button>
        </div>
      </form>
    </div>
  `;
}
