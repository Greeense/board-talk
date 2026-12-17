// 카드 설정 창 (방 만들기): 카드 30장을 "번호 | 카드 내용 | 지명" 표로 보여 준다.
// 미션카드는 줄을 누르면 글을 고칠 수 있고(CardEditor), 벌칙카드는 글과 효과가 묶여 있어서 보기만 한다.
// 고친 글은 카드의 custom에 들어가고, 방을 만들 때 그 방의 카드가 된다 (game.js의 cardText).
// 여기서 본 지명 번호가 게임에서도 그대로 나온다 (game.js의 drawTargets, refitTargets).
import { html, useState } from '../lib.js';
import { CARD_TEXT_MAX, cardText } from '../game/game.js';
import { KINDS, kindVars } from './kinds.js';
import { CardFace } from './CardFace.js';
import { CloseButton, NextIcon, PencilIcon, PrevIcon } from './icons.js';

const isChanged = (card) => cardText(card) !== card.text;

// people: 참가자 [{ num, name }] (지명 표시에 쓴다). onEdit(id, 글)이 없으면 보기만 한다.
export function CardSettings({ kind, cards, people, onEdit, onClose }) {
  const [editing, setEditing] = useState(null); // 고치는 중인 카드가 몇 번째인지 (목록을 보는 중이면 null)
  const half = Math.ceil(cards.length / 2);
  const title = KINDS[kind].name + '카드 설정';
  const changed = cards.filter(isChanged).length;

  if (editing !== null) {
    const move = (step) => setEditing((editing + step + cards.length) % cards.length);
    return html`<${CardEditor}
      key=${cards[editing].id}
      kind=${kind}
      card=${cards[editing]}
      people=${people}
      onText=${(text) => onEdit(cards[editing].id, text)}
      onPrev=${() => move(-1)}
      onNext=${() => move(1)}
      onClose=${() => setEditing(null)}
    />`;
  }

  const row = (c, i) => html`
    <tr key=${c.id} className=${(onEdit ? 'can-edit' : '') + (isChanged(c) ? ' is-changed' : '')} onClick=${onEdit && (() => setEditing(i))}>
      <td>${c.id}</td>
      <td>${onEdit ? html`<button type="button" aria-label=${c.id + '번 카드 고치기: ' + cardText(c)}><span>${cardText(c)}</span><${PencilIcon} size=${28} /></button>` : c.text}</td>
      <td>${c.target ? html`<b>${c.target}번</b>` : '-'}</td>
    </tr>
  `;
  const table = (from, to) => html`
    <table className="cards-table">
      <thead>
        <tr><th>번호</th><th>카드 내용</th><th>지명</th></tr>
      </thead>
      <tbody>${cards.slice(from, to).map((c, k) => row(c, from + k))}</tbody>
    </table>
  `;
  return html`
    <div className="overlay">
      <div className="dialog cards-dialog" role="dialog" aria-label=${title} style=${kindVars(kind)}>
        <${CloseButton} onClick=${onClose} />
        <h2><i className="card-mark" aria-hidden="true"></i>${title}</h2>
        <p>
          ${onEdit
            ? changed
              ? html`<b>${changed}장을 바꿨어요.</b> 바꾼 카드는 이 방에서만 나와요.`
              : '줄을 누르면 카드 내용을 바꿀 수 있어요. 바꾼 카드는 이 방에서만 나와요.'
            : '벌칙카드는 보기만 할 수 있어요. 지명 번호는 참가 인원 안에서 랜덤으로 정해졌어요.'}
        </p>
        <div className="cards-tables">${table(0, half)}${table(half)}</div>
      </div>
    </div>
  `;
}

// 카드 한 장 고치기: 왼쪽은 게임에 나올 카드 모습, 오른쪽은 글 쓰는 칸. 쓰는 대로 바로 바뀐다.
// 엔터를 치면 다음 카드로 넘어가서 여러 장을 이어서 쓸 수 있다.
function CardEditor({ kind, card, people, onText, onPrev, onNext, onClose }) {
  const name = KINDS[kind].name + '카드 ' + card.id + '번';
  const submit = (e) => {
    e.preventDefault();
    onNext();
  };
  return html`
    <div className="overlay">
      <form className="dialog card-editor" role="dialog" aria-label=${name + ' 고치기'} style=${kindVars(kind)} onSubmit=${submit}>
        <${CardFace} kind=${kind} card=${{ ...card, text: cardText(card) }} people=${people} />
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
            onChange=${(e) => onText(e.target.value)}
          />
          <p>${CARD_TEXT_MAX}글자까지 쓸 수 있어요. 비우면 원래 글이 나와요.</p>
          <div className="editor-row">
            <button type="button" className="btn btn-white" aria-label="이전 카드" onClick=${onPrev}><${PrevIcon} size=${64} /></button>
            <button type="button" className="btn btn-white editor-reset" disabled=${!card.custom} onClick=${() => onText('')}>원래대로</button>
            <button type="submit" className="btn btn-white" aria-label="다음 카드"><${NextIcon} size=${64} /></button>
          </div>
          <button type="button" className="btn btn-red editor-done" onClick=${onClose}>다 썼어요</button>
        </div>
      </form>
    </div>
  `;
}
