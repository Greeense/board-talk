// 게임 이름표 (대기실·게임·결과 화면의 왼쪽 위)와 주사위 그림.
import { html } from '../lib.js';

export const DiceIcon = () => html`
  <svg width="56" height="56" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="2"></rect>
    <circle cx="8" cy="8" r="1.6" fill="#FFFFFF"></circle><circle cx="16" cy="8" r="1.6" fill="#FFFFFF"></circle>
    <circle cx="12" cy="12" r="1.6" fill="#FFFFFF"></circle><circle cx="8" cy="16" r="1.6" fill="#FFFFFF"></circle>
    <circle cx="16" cy="16" r="1.6" fill="#FFFFFF"></circle>
  </svg>
`;

export function Brand({ sub }) {
  return html`
    <div className="brand">
      <span className="brand-badge"><${DiceIcon} /></span>
      <span>
        <b>Cheer Cup!</b>
        <small>${sub}</small>
      </span>
    </div>
  `;
}
