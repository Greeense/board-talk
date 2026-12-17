// 방을 이 기기에 저장하고, 불러오고, 지운다. 브라우저 저장소(localStorage)의 board-talk:rooms 한 곳에 방 목록을 둔다.
// 방 하나 = 게임 상태(game.js) + 제목·비밀번호·저장한 때. 참가자 사진도 방 안에 들어 있어서 방을 지우면 같이 지워진다.
import { createGame, startGame } from './game.js';
import { hashPassword } from './password.js';

// 저장을 막아 둔 브라우저에서는 localStorage라고 부르기만 해도 오류가 난다. 그래서 꼭 try 안에서 꺼낸다.
// store는 테스트할 때만 넣는다.
const ROOMS = 'board-talk:rooms';
const OPEN = 'board-talk:open'; // 지금 열어 둔 방 id. 새로고침하면 그 방으로 바로 돌아간다 (창을 닫으면 사라진다)

const newId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// 제목을 비우면 "12월 17일 모임"
export const defaultTitle = (date = new Date()) => date.getMonth() + 1 + '월 ' + date.getDate() + '일 모임';

// 새 방: 순서까지 섞어서 대기실에 들어갈 준비를 한다. game에는 createGame이 받는 것(참가자, 칸, 카드 등)을 넣는다.
export function createRoom({ title = '', password = '', random = Math.random, ...game }) {
  const id = newId();
  return {
    id,
    title: title.trim() || defaultTitle(),
    passwordHash: hashPassword(password, id),
    updatedAt: 0, // saveRoom이 저장한 때를 적는다
    ...startGame(createGame({ ...game, random }), random),
  };
}

// 망가진 방 하나 때문에 목록 전체가 안 열리지 않게, 순서와 참가자가 맞는 방만 쓴다
function looksRight(r) {
  if (typeof r?.id !== 'string' || ![r.players, r.order, r.board].every(Array.isArray)) return false;
  const known = (id) => r.players.some((p) => p?.id === id);
  return r.order.length === r.players.length && r.order.every(known) && known(r.order[r.turnIndex]) && (r.phase !== 'finished' || known(r.winnerId));
}

// 저장된 방 목록 (최근에 한 방부터). 저장된 것이 깨졌거나 저장소를 쓸 수 없으면 빈 목록.
export function loadRooms(store) {
  try {
    const list = JSON.parse((store ?? localStorage).getItem(ROOMS) ?? '[]');
    return Array.isArray(list) ? list.filter(looksRight).sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

function write(rooms, store) {
  try {
    (store ?? localStorage).setItem(ROOMS, JSON.stringify(rooms));
    return true;
  } catch {
    return false; // 자리가 꽉 찼거나(약 5MB) 저장을 막아 둔 브라우저
  }
}

// 저장했으면 true, 못 했으면 false. 같은 방이 있으면 바꿔 넣는다.
export function saveRoom(room, store, now = Date.now()) {
  return write([{ ...room, updatedAt: now }, ...loadRooms(store).filter((r) => r.id !== room.id)], store);
}

export function deleteRoom(id, store) {
  return write(loadRooms(store).filter((r) => r.id !== id), store);
}

export function rememberOpen(id, store) {
  try {
    const box = store ?? sessionStorage;
    if (id) box.setItem(OPEN, id);
    else box.removeItem(OPEN);
  } catch {
    // 저장을 막아 둔 브라우저: 새로고침하면 홈부터 시작한다
  }
}

export function openRoomId(store) {
  try {
    return (store ?? sessionStorage).getItem(OPEN);
  } catch {
    return null;
  }
}
