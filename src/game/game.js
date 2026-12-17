// Cheer Cup! 게임 규칙.
// 화면(React)도 3D(Three.js)도 전혀 모른다. 방 상태를 받아서 새 방 상태를 돌려주기만 한다.
// 그래서 브라우저 없이 node로 규칙만 따로 테스트할 수 있다 (tests/game.test.js).
//
// 여기에 있는 것: 방 만들기(카드 지명 번호), 순서 섞기, 주사위와 이동, 칸 효과, 카드, 쉬기, 순위.
// 방을 이 기기에 저장하고 지우는 것은 storage.js, 비밀번호는 password.js가 한다.
//
// 한 차례의 흐름 (phase):
//   waiting ─rollDice→ moving ─applyCell→ 미션·벌칙칸: cardReady ─dealCards→ cardPicking ─pickCard→ mission 또는 effect
//                                         앞으로칸: effect · 골: finished
//   mission: startMission(60초 세기 시작) 또는 redrawCard(cardPicking으로 돌아가 다시 고르기)
//            시작한 뒤에는 pauseMission(멈춤) · resumeMission(이어서 세기) · resetMission(처음 시간으로)
//   mission·effect ─nextTurn→ waiting (다음 사람)

export const DICE_SIDES = 6;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const MISSION_SECONDS = 60;
export const CARD_CHOICES = 3; // 한 번에 펼치는 카드 수
export const CARD_TEXT_MAX = 40; // 방 만들기에서 고쳐 쓰는 카드 글의 길이

// 카드에 나올 글. 방을 만들 때 고쳐 쓴 글(custom)이 있으면 그 글이고, 비었으면 원래 글(text)이다.
export const cardText = (card) => card.custom?.trim() || card.text;

const pickNumber = (count, random) => Math.min(count, Math.floor(random() * count) + 1); // 1 ~ count

// 지명 카드(named)마다 지명 번호(target)를 참가자 수 안에서 랜덤으로 정한다. 지명 카드가 아니면 null.
export function drawTargets(cards, count, random = Math.random) {
  return cards.map((c) => ({ ...c, target: c.named ? pickNumber(count, random) : null }));
}

// 방을 만드는 중에 참가자 수가 바뀌었을 때 지명 번호 맞추기. 되도록 이미 정한 번호를 그대로 둔다.
// 줄이면: 범위를 넘는 번호만 다시 정한다. 늘리면: 새로 온 번호도 똑같은 가능성으로 지명되게, 그만큼만 새 번호로 바꾼다.
export function refitTargets(cards, before, after, random = Math.random) {
  return cards.map((c) => {
    if (!c.named) return c;
    if (c.target > after) return { ...c, target: pickNumber(after, random) };
    const k = after > before ? pickNumber(after, random) : 0;
    return k > before ? { ...c, target: k } : c;
  });
}

// 새 게임(방)을 만든다.
// players: [{ id?, name, photo?, color, base, drink }] (색과 컵 내용물은 규칙에 쓰지 않고 그대로 들고만 있는다)
// board: [{ type, value? }], missions: [{ id, text, custom?, named?, target? }], penalties: [{ id, text, effect, value?, named?, target? }]
// 지명 번호(target)는 방 만들기 화면에서 정해 온 것을 쓰고, 없으면 여기서 정한다. 그 방에서는 바뀌지 않는다.
export function createGame({
  players,
  board,
  mapId = 'field',
  missions = [],
  penalties = [],
  missionSeconds = MISSION_SECONDS,
  random = Math.random,
}) {
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error('참가자는 ' + MIN_PLAYERS + '~' + MAX_PLAYERS + '명이어야 해요');
  }
  if (!Array.isArray(board) || board.length < 2) throw new Error('보드 칸이 없어요');
  const list = players.map((p, i) => {
    const name = p.name?.trim() || i + 1 + '번'; // 이름을 비우면 번호로 부른다
    return { ...p, id: p.id ?? 'p' + (i + 1), num: i + 1, name, photo: p.photo ?? null, position: 0, skipTurns: 0 };
  });
  const target = (c) => (!c.named ? null : c.target >= 1 && c.target <= list.length ? c.target : pickNumber(list.length, random));
  return {
    mapId,
    board: board.map((c, i) => ({ index: i, type: c.type, value: c.value ?? null })),
    players: list,
    order: list.map((p) => p.id), // 진행 순서. 처음에는 참가자 번호 순서이고 startGame이 섞는다
    turnIndex: 0,
    // waiting: 주사위를 기다림 · moving: 굴려서 이동함 · cardReady: 카드 뽑기를 기다림 · cardPicking: 3장 중 고르는 중
    // mission: 미션카드를 뽑음 (missionEndsAt과 missionPausedMs가 둘 다 비어 있으면 아직 시작 전) · effect: 앞으로·뒤로·쉬기·행동 벌칙을 보여 주는 중 · finished: 누가 골인해서 끝남
    phase: 'waiting',
    lastRoll: null,
    winnerId: null,
    missionCards: missions.map((c) => ({ id: c.id, text: cardText(c), target: target(c) })),
    penaltyCards: penalties.map((c) => ({ id: c.id, text: c.text, effect: c.effect, value: c.value ?? 0, target: target(c) })),
    used: { mission: [], penalty: [] }, // 이번 판에 뽑은 카드 id
    missionSeconds,
    skipped: [], // 이번 차례가 오기 전에 쉬어서 건너뛴 사람 [{ playerId, left }]
    started: false, // 대기실에서 "게임 시작"을 눌렀는지
    ...noCard,
  };
}

// 한 차례 동안만 쓰는 칸들. 차례가 넘어가면 비운다.
const noCard = {
  cardKind: null, // 지금 뽑을 카드: 'mission' | 'penalty'
  cardChoices: [], // 펼친 3장의 id
  drawnCard: null, // 고른 카드
  doerId: null, // 그 카드를 할 사람 (지명 카드면 지명된 사람)
  missionEndsAt: null, // 미션이 끝나는 시각. 세는 중이 아니면 null (새로고침해도 처음부터 다시 세지 않게 시각으로 둔다)
  missionPausedMs: null, // 멈춰 두었을 때 남은 시간(1000분의 1초). 멈춘 동안에는 missionEndsAt이 null이다
  effect: null, // { kind: 'forward' | 'back' | 'rest' | 'act', playerId, value, from?, to?, path? }
};

// 한 판 준비: 진행 순서를 랜덤으로 섞고, 모두 출발 칸에서 쉬는 턴 없이 시작한다.
// 대기실에 들어올 때, "다시 섞기", "한 판 더" 모두 이 함수를 부른다.
// 참가자 번호와 지명 번호는 방을 만들 때 정한 그대로이고, 카드는 이번 판에 하나도 안 쓴 상태가 된다.
export function startGame(room, random = Math.random) {
  return {
    ...room,
    ...noCard,
    players: room.players.map((p) => ({ ...p, position: 0, skipTurns: 0 })),
    order: shuffle(room.players.map((p) => p.id), random),
    turnIndex: 0,
    phase: 'waiting',
    lastRoll: null,
    winnerId: null,
    used: { mission: [], penalty: [] },
    skipped: [],
    started: false,
  };
}

// 대기실에서 "게임 시작"을 눌렀을 때
export const beginGame = (room) => ({ ...room, started: true });

// 저장된 방이 어디까지 갔는지: 'ready' 아직 시작 전 · 'playing' 하는 중 · 'done' 끝남
export const roomStatus = (room) => (room.phase === 'finished' ? 'done' : room.started ? 'playing' : 'ready');

// 뒤에서부터 한 자리씩, 아직 안 정해진 것 중 하나를 골라 넣는다. 모든 순서가 나올 가능성이 같다.
function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.min(i, Math.floor(random() * (i + 1)));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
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

export const deckOf = (room, kind) => (kind === 'penalty' ? room.penaltyCards : room.missionCards);
export const cardById = (room, kind, id) => deckOf(room, kind).find((c) => c.id === id) ?? null;

// 도착한 칸의 효과. 미션·벌칙칸이면 카드 뽑기를 기다리고, 앞으로칸이면 그만큼 옮긴다.
// 주사위로 도착했을 때 한 번만 부른다 (효과로 옮겨간 칸의 효과는 다시 실행하지 않는다).
export function applyCell(room) {
  if (room.phase !== 'moving') throw new Error('지금은 칸 효과를 쓸 수 없어요 (' + room.phase + ')');
  const me = currentPlayer(room);
  const cell = room.board[me.position];
  if (cell.type === 'mission' || cell.type === 'penalty') return { ...room, ...noCard, phase: 'cardReady', cardKind: cell.type };
  if (cell.type === 'forward') return moveBy(room, me.id, cell.value ?? 0, 'forward');
  return room;
}

// 효과로 옮기기: 출발보다 뒤로, 골보다 앞으로는 가지 않는다. 앞으로 가다 골에 닿으면 바로 끝난다.
function moveBy(room, id, steps, kind) {
  const from = playerById(room, id).position;
  const goal = goalIndex(room);
  const to = Math.min(goal, Math.max(0, from + steps));
  const dir = Math.sign(to - from);
  const path = Array.from({ length: Math.abs(to - from) }, (_, k) => from + dir * (k + 1));
  const finished = to === goal;
  return {
    ...room,
    players: room.players.map((p) => (p.id === id ? { ...p, position: to } : p)),
    phase: finished ? 'finished' : 'effect',
    winnerId: finished ? id : null,
    effect: { kind, playerId: id, value: Math.abs(steps), from, to, path },
  };
}

// 남은 카드 중 3장을 펼친다. 남은 카드가 3장보다 적으면 쓴 카드까지 다시 섞는다.
export function dealCards(room, random = Math.random) {
  if (room.phase !== 'cardReady') throw new Error('지금은 카드를 뽑을 수 없어요 (' + room.phase + ')');
  const kind = room.cardKind;
  const all = deckOf(room, kind).map((c) => c.id);
  if (all.length < CARD_CHOICES) throw new Error('카드가 ' + CARD_CHOICES + '장보다 적어요');
  let used = room.used[kind];
  let pool = all.filter((id) => !used.includes(id));
  if (pool.length < CARD_CHOICES) {
    used = [];
    pool = all;
  }
  pool = [...pool];
  const cardChoices = [];
  while (cardChoices.length < CARD_CHOICES) {
    const k = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    cardChoices.push(pool.splice(k, 1)[0]);
  }
  return { ...room, phase: 'cardPicking', cardChoices, used: { ...room.used, [kind]: used } };
}

// 펼친 3장 중 index번째(0~2)를 고른다. 지명 카드면 지명된 번호의 참가자가, 아니면 뽑은 사람이 한다.
// 미션은 startMission을 부를 때까지 기다리고, 벌칙은 바로 적용한다.
export function pickCard(room, index) {
  if (room.phase !== 'cardPicking') throw new Error('지금은 카드를 고를 수 없어요 (' + room.phase + ')');
  const kind = room.cardKind;
  const card = cardById(room, kind, room.cardChoices[index]);
  if (!card) throw new Error('없는 카드예요');
  const doer = room.players.find((p) => p.num === card.target) ?? currentPlayer(room);
  const base = {
    ...room,
    used: { ...room.used, [kind]: [...room.used[kind], card.id] },
    drawnCard: card,
    doerId: doer.id,
  };
  if (kind === 'mission') return { ...base, phase: 'mission', missionEndsAt: null, missionPausedMs: null };
  if (card.effect === 'back') return moveBy(base, doer.id, -card.value, 'back');
  if (card.effect === 'rest') {
    return {
      ...base,
      phase: 'effect',
      players: base.players.map((p) => (p.id === doer.id ? { ...p, skipTurns: p.skipTurns + card.value } : p)),
      effect: { kind: 'rest', playerId: doer.id, value: card.value },
    };
  }
  return { ...base, phase: 'effect', effect: { kind: 'act', playerId: doer.id, value: 0 } };
}

const inMission = (room) => room.phase === 'mission';
// 시간을 멈춰 둔 상태인지. (이 기능이 생기기 전에 저장한 방에는 missionPausedMs가 아예 없다)
export const missionPaused = (room) => inMission(room) && (room.missionPausedMs ?? null) !== null;
export const missionReady = (room) => inMission(room) && room.missionEndsAt === null && !missionPaused(room); // 시작 전

// "미션 시작": now부터 60초 뒤를 끝나는 시각으로 적는다
export function startMission(room, now = Date.now()) {
  if (!missionReady(room)) throw new Error('지금은 미션을 시작할 수 없어요 (' + room.phase + ')');
  return { ...room, missionEndsAt: now + room.missionSeconds * 1000 };
}

// "다시 뽑기": 미션을 시작하기 전에만 할 수 있다. 새로 3장을 펼친다.
// 안 하기로 한 카드도 뽑은 카드로 쳐서 이번 판에는 다시 나오지 않는다. 몇 번이든 다시 뽑을 수 있다.
export function redrawCard(room, random = Math.random) {
  if (!missionReady(room)) throw new Error('지금은 다시 뽑을 수 없어요 (' + room.phase + ')');
  return dealCards({ ...room, ...noCard, phase: 'cardReady', cardKind: room.cardKind }, random);
}

// 멈춤: 남은 시간을 적어 둔다. 누르는 사이에 시간이 다 됐으면 멈출 것이 없으니 그대로 돌려준다.
export function pauseMission(room, now = Date.now()) {
  if (!inMission(room) || room.missionEndsAt === null) throw new Error('시간을 세는 중이 아니에요 (' + room.phase + ')');
  if (now >= room.missionEndsAt) return room;
  return { ...room, missionEndsAt: null, missionPausedMs: room.missionEndsAt - now };
}

// 다시: 멈춘 때 남아 있던 시간부터 이어서 센다
export function resumeMission(room, now = Date.now()) {
  if (!missionPaused(room)) throw new Error('멈춰 둔 미션이 아니에요 (' + room.phase + ')');
  return { ...room, missionEndsAt: now + room.missionPausedMs, missionPausedMs: null };
}

// 초기화: 처음 시간으로 되돌려 멈춰 둔다. 세는 중, 멈춘 때, 시간이 다 된 뒤 모두 할 수 있다.
// 이미 시작한 미션이라서 "다시 뽑기"는 할 수 없다.
export function resetMission(room) {
  if (!inMission(room) || missionReady(room)) throw new Error('미션을 아직 시작하지 않았어요');
  return { ...room, missionEndsAt: null, missionPausedMs: room.missionSeconds * 1000 };
}

// 미션이 몇 초 남았는지 (0이면 끝). 시작하기 전이면 처음 시간 그대로다.
export function missionLeft(room, now = Date.now()) {
  if (missionReady(room)) return room.missionSeconds;
  return Math.max(0, Math.ceil((room.missionPausedMs ?? room.missionEndsAt - now) / 1000));
}

// 다음 사람 차례로 넘긴다. 쉬는 사람(skipTurns > 0)은 1턴 줄이고 건너뛰고, 누구를 건너뛰었는지 skipped에 적는다.
// 카드를 아직 안 뽑았거나, 미션을 시작하지 않았거나, 미션 시간이 남았으면 넘길 수 없다.
export function nextTurn(room, now = Date.now()) {
  if (room.phase === 'finished') return room;
  if (room.phase === 'waiting') throw new Error('아직 주사위를 굴리지 않았어요');
  if (room.phase === 'cardReady' || room.phase === 'cardPicking') throw new Error('카드를 먼저 뽑아야 해요');
  if (missionReady(room)) throw new Error('미션을 아직 시작하지 않았어요');
  if (inMission(room) && missionLeft(room, now) > 0) throw new Error('미션 시간이 아직 남았어요');
  const n = room.order.length;
  const players = room.players.map((p) => ({ ...p }));
  const byId = (id) => players.find((p) => p.id === id);
  const skipped = [];
  let idx = room.turnIndex;
  // 모두 쉬는 중이어도 1턴씩 줄어들기 때문에 반드시 끝난다
  for (;;) {
    idx = (idx + 1) % n;
    const p = byId(room.order[idx]);
    if (p.skipTurns > 0) {
      p.skipTurns -= 1;
      skipped.push({ playerId: p.id, left: p.skipTurns });
      continue;
    }
    break;
  }
  return { ...room, ...noCard, players, turnIndex: idx, phase: 'waiting', skipped };
}

// 순위: 골까지 남은 칸(left)이 적을수록 앞이다. 골인한 사람은 0칸 남아서 1등이 된다.
// 남은 칸이 같으면 같은 등수이고, 다음 사람은 그 수만큼 건너뛴다 (1, 2, 2, 4).
// 말 위치만 보면 되므로 순위를 방에 따로 저장하지 않는다.
export function rankPlayers(room) {
  const goal = goalIndex(room);
  const left = (p) => goal - p.position;
  return room.players
    .map((p) => ({
      playerId: p.id,
      position: p.position,
      left: left(p),
      rank: 1 + room.players.filter((q) => left(q) < left(p)).length,
    }))
    .sort((a, b) => a.rank - b.rank);
}
