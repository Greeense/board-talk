// 카드 30장 섞기 → 3장 펼치기 → 고른 카드 뒤집기.
// 어떤 3장이 나올지는 game.js(dealCards)가 정한다. 여기서는 그 카드를 보여 주기만 한다.
import { html, useState, useEffect } from '../lib.js';
import { KINDS, kindVars, chipStyle, whoText } from './kinds.js';

const DECK = 30; // 화면에 그리는 카드 수. 맨 위 3장이 펼쳐진다.
const STEPS = 6; // 섞는 동작 횟수
const STEP_MS = 260;
export const SHUFFLE_MS = STEP_MS * (STEPS + 1) + 80;
export const FLIP_MS = 2000; // 뒤집힌 카드를 보여 주는 시간
const SPREAD = 400; // 펼친 카드 사이 간격

// k번째 카드의 자리
function place(k, slot, step, beat, picked) {
  const at = { x: 0, y: -k * 0.8, r: (((k * 37) % 9) - 4) * 0.7, s: 1, op: 1, z: k, dur: 0.26 };
  if (step === 'shuffle') {
    if (beat % 2 === 1) {
      const side = (k + beat) % 4 < 2 ? -1 : 1;
      return { ...at, x: side * 200, y: at.y + side * 10, r: side * 9 };
    }
    return beat > 0 ? { ...at, z: (k * 7 + beat * 11) % DECK } : at;
  }
  if (slot < 0) return { ...at, y: 150, s: 0.7, op: 0, dur: 0.45 };
  if (step === 'flip') {
    if (slot === picked) return { ...at, x: 0, y: 16, r: 0, s: 1.5, z: 200, dur: 0.45 };
    return { ...at, x: (slot - 1) * SPREAD, y: 60, r: 0, op: 0, z: 100 + slot, dur: 0.45 };
  }
  return { ...at, x: (slot - 1) * SPREAD, y: 0, r: 0, z: 100 + slot, dur: 0.45 };
}

// step: 'shuffle' | 'pick' | 'flip', cards: 펼칠 3장, left: 남은 카드 수
export function CardPicker({ kind, step, cards, picked, left, person, people, onPick }) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setBeat((b) => Math.min(STEPS, b + 1)), STEP_MS);
    return () => clearInterval(timer);
  }, []);

  const k = KINDS[kind];
  const title = step === 'shuffle' ? '카드 30장을 섞고 있어요' : step === 'pick' ? person.name + '님, 한 장을 골라요' : person.name + '님이 뽑은 카드';

  const deck = Array.from({ length: DECK }, (_, i) => {
    const slot = i - (DECK - cards.length);
    const p = place(i, slot, step, beat, picked);
    const style = {
      transform: 'translate(' + p.x + 'px, ' + p.y + 'px) rotate(' + p.r + 'deg) scale(' + p.s + ')',
      zIndex: p.z,
      opacity: p.op,
      transition: 'transform ' + p.dur + 's ease, opacity 0.35s',
    };
    if (slot < 0) {
      return html`<div key=${i} className="card" style=${style} aria-hidden="true"><div className="card-inner"><span className="card-back">?</span></div></div>`;
    }
    const card = cards[slot];
    const open = step === 'flip' && slot === picked;
    const canPick = step === 'pick';
    const target = card.target ? people.find((q) => q.num === card.target) : null;
    return html`
      <button
        key=${i}
        type="button"
        className=${'card' + (canPick ? ' can-pick' : '')}
        style=${style}
        disabled=${!canPick}
        aria-label=${slot + 1 + '번 카드'}
        onClick=${() => onPick(slot)}
      >
        <span className=${'card-inner' + (open ? ' is-flipped' : '')}>
          <span className="card-back">?</span>
          <span className="card-face">
            ${open &&
            html`
              <span className="chip" style=${chipStyle(kind)}>${k.name}카드</span>
              ${target && html`<span className="card-who">${whoText(target)}</span>`}
              <span className="card-text">${card.text}</span>
            `}
          </span>
        </span>
        <span className="card-badge" style=${{ opacity: canPick ? 1 : 0 }}>${slot + 1}</span>
      </button>
    `;
  });

  return html`
    <div className="overlay" role="dialog" aria-label=${k.name + ' 카드 뽑기'} style=${kindVars(kind)}>
      <span className="chip" style=${chipStyle(kind)}>${k.name} 카드 뽑기</span>
      <h2 className="cards-title">${title}</h2>
      <div className="card-area">${deck}</div>
      <p className="cards-hint">${step === 'pick' ? '카드 한 장을 눌러 주세요 · 남은 카드 ' + left + '장' : ''}</p>
    </div>
  `;
}
