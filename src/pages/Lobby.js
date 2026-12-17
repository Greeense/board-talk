// 로비: 이 기기에 저장된 방 목록 (홈의 "이어 하기"로 들어온다). 시안은 design/Lobby.dc.html.
// 방을 누르면 비밀번호를 물어보고 이어서 하고, 휴지통을 누르면 한 번 더 물어보고 지운다.
import { html, useState } from '../lib.js';
import { currentPlayer, playerById, roomStatus } from '../game/game.js';
import { checkPassword } from '../game/password.js';
import { Medal } from '../components/TurnList.js';
import { AskPopup } from '../components/AskPopup.js';
import { BackButton, LockIcon, PlusIcon, TrashIcon } from '../components/icons.js';

const STATUS = { ready: '대기 중', playing: '진행 중', done: '끝남' };

function progress(room) {
  const status = roomStatus(room);
  if (status === 'ready') return '아직 시작 전';
  if (status === 'done') return '1등 ' + playerById(room, room.winnerId).name;
  const far = Math.max(...room.players.map((p) => p.position));
  return currentPlayer(room).name + '님 차례 · ' + (far === 0 ? '모두 출발 칸' : far + '번 칸까지 진행');
}

export function Lobby({ rooms, onOpen, onDelete, onNew, onBack }) {
  const [asking, setAsking] = useState(null); // null | { room, act: 'open' | 'delete' }
  const checker = (room) => (room.passwordHash ? (password) => checkPassword(room, password) : null);
  const ask = (room, act) => (act === 'open' && !room.passwordHash ? onOpen(room) : setAsking({ room, act }));

  return html`
    <div className="lobby">
      <header className="page-head">
        <${BackButton} onClick=${onBack} />
        <h1>저장된 방</h1>
        <button type="button" className="btn btn-red lobby-new" onClick=${onNew}><${PlusIcon} size=${52} />새 게임</button>
      </header>

      ${rooms.length === 0
        ? html`<p className="lobby-empty">저장된 방이 없어요</p>`
        : html`
            <ul className="lobby-list">
              ${rooms.map(
                (room) => html`
                  <li key=${room.id} className="room">
                    <button type="button" className="room-open" onClick=${() => ask(room, 'open')} aria-label=${room.title + ' 열기'}>
                      <span className="room-title">
                        <b>${room.title}</b>
                        ${room.passwordHash && html`<${LockIcon} size=${40} />`}
                      </span>
                      <span className="room-sub">${room.players.length}명 · ${progress(room)}</span>
                      <span className="room-foot">
                        <span className="room-faces">${room.players.map((p) => html`<${Medal} key=${p.id} person=${p} size=${64} />`)}</span>
                        <span className=${'room-status is-' + roomStatus(room)}>${STATUS[roomStatus(room)]}</span>
                      </span>
                    </button>
                    <button type="button" className="room-delete" aria-label=${room.title + ' 지우기'} onClick=${() => ask(room, 'delete')}>
                      <${TrashIcon} size=${48} />
                    </button>
                  </li>
                `,
              )}
            </ul>
          `}
      <p className="page-note">방은 이 기기, 이 브라우저에만 저장돼요.</p>

      ${asking?.act === 'open' &&
      html`<${AskPopup}
        title=${asking.room.title}
        text="방을 열려면 비밀번호를 적어 주세요."
        check=${checker(asking.room)}
        yes="열기"
        onYes=${() => onOpen(asking.room)}
        onClose=${() => setAsking(null)}
      />`}
      ${asking?.act === 'delete' &&
      html`<${AskPopup}
        title="이 방을 지울까요?"
        text=${'"' + asking.room.title + '" 방과 참가자 사진이 이 기기에서 지워져요. 되돌릴 수 없어요.'}
        check=${checker(asking.room)}
        yes="지우기"
        onYes=${() => {
          onDelete(asking.room);
          setAsking(null);
        }}
        onClose=${() => setAsking(null)}
      />`}
    </div>
  `;
}
