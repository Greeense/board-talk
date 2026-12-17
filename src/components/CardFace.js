// 카드 앞면: 위쪽에 글, 얇은 줄, 아래쪽에 그림. 카드 고르기(CardPicker)와 뽑은 뒤 화면(CardStage)이 같이 쓴다.
// show가 false면 글을 비워 둔다 (뒤집기 전에 내용이 새어 나가지 않게).
import { html } from '../lib.js';
import { CARD_IMAGES, KINDS, chipStyle, whoText } from './kinds.js';

const LONG = 28; // 이보다 긴 글은 글씨를 줄여야 글 자리에 다 들어간다 (game.js의 CARD_TEXT_MAX까지)

export function CardFace({ kind, card, people, show = true }) {
  const target = card.target ? people.find((q) => q.num === card.target) : null;
  return html`
    <span className="card-face">
      <span className="card-words">
        ${show &&
        html`
          <span className="chip" style=${chipStyle(kind)}>${KINDS[kind].name}카드</span>
          ${target && html`<span className="card-who">${whoText(target)}</span>`}
          <span className=${'card-text' + ([...card.text].length > LONG ? ' is-long' : '')}>${card.text}</span>
        `}
      </span>
      <img className="card-image" src=${CARD_IMAGES[kind]} alt="" draggable=${false} />
    </span>
  `;
}
