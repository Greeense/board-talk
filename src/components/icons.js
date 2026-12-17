// 여러 화면에서 같이 쓰는 작은 그림과 버튼.
import { html } from '../lib.js';

export function Icon({ size = 48, width = 2.2, fill = 'none', children }) {
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" fill=${fill} stroke="currentColor" strokeWidth=${width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      ${children}
    </svg>
  `;
}

export const PlusIcon = ({ size }) => html`<${Icon} size=${size} width=${2.6}><path d="M12 5v14M5 12h14"></path><//>`;
export const LockIcon = ({ size }) => html`<${Icon} size=${size}><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path><//>`;
export const TrashIcon = ({ size }) => html`<${Icon} size=${size}><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"></path><//>`;
export const CameraIcon = ({ size }) => html`<${Icon} size=${size}><path d="M4 8h3l2-3h6l2 3h3v11H4z"></path><circle cx="12" cy="13" r="3.5"></circle><//>`;
export const DownloadIcon = ({ size }) => html`<${Icon} size=${size}><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"></path><//>`;
export const HomeIcon = ({ size }) => html`<${Icon} size=${size}><path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5"></path><//>`;

// 창 오른쪽 위 X
export const CloseButton = ({ onClick }) => html`
  <button type="button" className="dialog-close" aria-label="닫기" onClick=${onClick}>
    <${Icon} width=${2.6}><path d="M6 6l12 12M18 6L6 18"></path><//>
  </button>
`;

// 화면 왼쪽 위 뒤로 가기
export const BackButton = ({ onClick, label = '홈으로' }) => html`
  <button type="button" className="btn btn-white back-btn" aria-label=${label} onClick=${onClick}>
    <${Icon} size=${56} width=${2.6}><path d="M15 18l-6-6 6-6"></path><//>
  </button>
`;
