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
export const PencilIcon = ({ size }) => html`<${Icon} size=${size}><path d="M5 19l1-4L16.5 4.5l3 3L9 18z"></path><//>`;
export const PrevIcon = ({ size }) => html`<${Icon} size=${size} width=${2.6}><path d="M15 18l-6-6 6-6"></path><//>`;
export const NextIcon = ({ size }) => html`<${Icon} size=${size} width=${2.6}><path d="M9 18l6-6-6-6"></path><//>`;
export const LockIcon = ({ size }) => html`<${Icon} size=${size}><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path><//>`;
export const TrashIcon = ({ size }) => html`<${Icon} size=${size}><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"></path><//>`;
export const CameraIcon = ({ size }) => html`<${Icon} size=${size}><path d="M4 8h3l2-3h6l2 3h3v11H4z"></path><circle cx="12" cy="13" r="3.5"></circle><//>`;
export const DownloadIcon = ({ size }) => html`<${Icon} size=${size}><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"></path><//>`;
// 미션 시간 버튼 (영상 재생기 모양)
export const PlayIcon = ({ size }) => html`<${Icon} size=${size} fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"></path><//>`;
export const PauseIcon = ({ size }) => html`<${Icon} size=${size} fill="currentColor"><path d="M7.5 6v12h1.5v-12zM15 6v12h1.5v-12z"></path><//>`;
export const ResetIcon = ({ size }) => html`<${Icon} size=${size} width=${2.4}><path d="M5.2 4.2v5h5M5.6 8.8a7.4 7.4 0 1 1-.9 4.4"></path><//>`;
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
    <${PrevIcon} size=${56} />
  </button>
`;
