// 수다 보드게임 규칙.
// 화면(React)도 3D(Three.js)도 전혀 모른다. 방 상태를 받아서 새 방 상태를 돌려주기만 한다.
// 그래서 브라우저 없이 node로 규칙만 따로 테스트할 수 있다 (tests/game.test.js).
//
// 1단계: 차례, 주사위, 말 이동, 골인.
// 칸 효과와 카드(2단계), 순서 섞기와 순위(3단계), 방 저장(4단계)은 단계마다 여기에 더한다.

export const DICE_SIDES = 6;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

// 새 게임(방)을 만든다. players: [{ id?, name, photo? }], board: [{ type, value? }]
export function createGame({ players, board, mapId = 'field' }) {
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error('참가자는 ' + MIN_PLAYERS + '~' + MAX_PLAYERS + '명이어야 해요');
  }
  if (!Array.isArray(board) || board.length < 2) throw new Error('보드 칸이 없어요');
  const list = players.map((p, i) => ({
    id: p.id ?? 'p' + (i + 1),
    num: i + 1,
    name: p.name || i + 1 + '번',
    photo: p.photo ?? null,
    position: 0,
    skipTurns: 0,
  }));
  return {
    mapId,
    board: board.map((c, i) => ({ index: i, type: c.type, value: c.value ?? null })),
    players: list,
    order: list.map((p) => p.id), // 진행 순서 (3단계에서 섞는다)
    turnIndex: 0,
    phase: 'waiting', // waiting: 주사위를 기다림 · moving: 굴려서 이동함 · finished: 누가 골인해서 끝남
    lastRoll: null,
    winnerId: null,
  };
}

export const goalIndex = (room) => room.board.length - 1;
export const playerById = (room, id) => room.players.find((p) => p.id === id) ?? null;
export const currentPlayer = (room) => playerById(room, room.order[room.turnIndex]);

// 주사위 숫자 하나 (1~6). random은 0 이상 1 미만을 돌려주는 함수.
export function rollDie(random = Math.random) {
  const n = Math.floor(random() * DICE_SIDES) + 1;
  return Math.min(DICE_SIDES, Math.max(1, n));
}

// 지금 차례인 사람이 주사위를 굴린다.
// 돌려주는 것: 주사위 숫자, 지나간 칸 목록(도착 칸 포함), 이동한 방.
// 골은 숫자가 남아도 골에서 멈춘다 (넘어도 도착).
export function rollDice(room, random = Math.random) {
  if (room.phase !== 'waiting') throw new Error('지금은 주사위를 굴릴 수 없어요 (' + room.phase + ')');
  const me = currentPlayer(room);
  const value = rollDie(random);
  const goal = goalIndex(room);
  const path = [];
  for (let k = 1; k <= value && me.position + k <= goal; k++) path.push(me.position + k);
  const to = path.length ? path[path.length - 1] : me.position;
  const finished = to === goal;
  return {
    value,
    path,
    room: {
      ...room,
      players: room.players.map((p) => (p.id === me.id ? { ...p, position: to } : p)),
      lastRoll: { playerId: me.id, value, from: me.position, to },
      phase: finished ? 'finished' : 'moving',
      winnerId: finished ? me.id : null,
    },
  };
}

// 다음 사람 차례로 넘긴다. 쉬는 사람(skipTurns > 0)은 1턴 줄이고 건너뛴다.
export function nextTurn(room) {
  if (room.phase === 'finished') return room;
  const n = room.order.length;
  const players = room.players.map((p) => ({ ...p }));
  const byId = (id) => players.find((p) => p.id === id);
  let idx = room.turnIndex;
  // 모두 쉬는 중이어도 1턴씩 줄어들기 때문에 반드시 끝난다
  for (;;) {
    idx = (idx + 1) % n;
    const p = byId(room.order[idx]);
    if (p.skipTurns > 0) {
      p.skipTurns -= 1;
      continue;
    }
    break;
  }
  return { ...room, players, turnIndex: idx, phase: 'waiting' };
}
