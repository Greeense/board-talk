// game.js 규칙 테스트. 실행: node --test (프로젝트 폴더에서)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createGame, rollDie, rollDice, nextTurn, currentPlayer, goalIndex,
  applyCell, dealCards, pickCard, startMission, pauseMission, resumeMission, resetMission, missionPaused, missionReady, redrawCard, missionLeft, playerById, startGame, rankPlayers,
} from '../src/game/game.js';

const load = (name) => JSON.parse(readFileSync(new URL('../src/data/' + name, import.meta.url), 'utf8'));
const board = load('board.json').cells;
const missions = load('missions.json').cards;
const penalties = load('penalties.json').cards;
const people = (n) => Array.from({ length: n }, (_, i) => ({ name: '참가자' + (i + 1) }));
const always = (v) => () => (v - 1) / 6 + 0.01; // 늘 v가 나오는 주사위

test('보드는 27칸이고 칸 수가 기획과 같다', () => {
  assert.equal(board.length, 27);
  const count = (t) => board.filter((c) => c.type === t).length;
  assert.deepEqual([count('start'), count('mission'), count('forward'), count('penalty'), count('goal')], [1, 14, 4, 7, 1]);
  assert.equal(board[0].type, 'start');
  assert.equal(board[26].type, 'goal');
  assert.deepEqual(board.filter((c) => c.type === 'forward').map((c) => [c.index, c.value]), [[3, 3], [9, 2], [15, 4], [22, 5]]);
});

test('새 게임: 모두 출발 칸, 첫 사람 차례', () => {
  const room = createGame({ players: people(4), board });
  assert.equal(room.players.length, 4);
  assert.ok(room.players.every((p) => p.position === 0 && p.skipTurns === 0));
  assert.deepEqual(room.players.map((p) => p.num), [1, 2, 3, 4]);
  assert.equal(currentPlayer(room).id, 'p1');
  assert.equal(room.phase, 'waiting');
  assert.equal(goalIndex(room), 26);
});

test('참가자는 2~8명', () => {
  assert.throws(() => createGame({ players: people(1), board }));
  assert.throws(() => createGame({ players: people(9), board }));
  assert.doesNotThrow(() => createGame({ players: people(8), board }));
});

test('주사위는 1~6만 나온다', () => {
  assert.equal(rollDie(() => 0), 1);
  assert.equal(rollDie(() => 0.9999), 6);
  for (let i = 0; i < 500; i++) {
    const v = rollDie();
    assert.ok(v >= 1 && v <= 6);
  }
});

test('굴리면 그 수만큼 한 칸씩 지나가고, 원래 방은 바뀌지 않는다', () => {
  const room = createGame({ players: people(2), board });
  const r = rollDice(room, always(4));
  assert.equal(r.value, 4);
  assert.deepEqual(r.path, [1, 2, 3, 4]);
  assert.equal(r.room.players[0].position, 4);
  assert.equal(r.room.players[1].position, 0);
  assert.equal(r.room.phase, 'moving');
  assert.deepEqual(r.room.lastRoll, { playerId: 'p1', value: 4, from: 0, to: 4 });
  assert.equal(room.players[0].position, 0, '원래 방은 그대로');
});

test('굴린 뒤에는 차례를 넘겨야 다시 굴릴 수 있다', () => {
  const room = createGame({ players: people(2), board });
  const r = rollDice(room, always(2));
  assert.throws(() => rollDice(r.room));
  const next = nextTurn(r.room);
  assert.equal(currentPlayer(next).id, 'p2');
  assert.equal(next.phase, 'waiting');
});

test('차례는 순서대로 돌고 마지막 다음은 처음', () => {
  let room = createGame({ players: people(3), board });
  const seen = [];
  for (let i = 0; i < 6; i++) {
    seen.push(currentPlayer(room).id);
    room = nextTurn(rollDice(room, always(1)).room);
  }
  assert.deepEqual(seen, ['p1', 'p2', 'p3', 'p1', 'p2', 'p3']);
});

test('골은 숫자가 남아도 골에서 멈추고 바로 끝난다', () => {
  let room = createGame({ players: people(2), board });
  room = { ...room, players: room.players.map((p, i) => (i === 0 ? { ...p, position: 24 } : p)) };
  const r = rollDice(room, always(6));
  assert.deepEqual(r.path, [25, 26]);
  assert.equal(r.room.players[0].position, 26);
  assert.equal(r.room.phase, 'finished');
  assert.equal(r.room.winnerId, 'p1');
  assert.equal(nextTurn(r.room), r.room, '끝난 뒤에는 차례가 넘어가지 않는다');
  assert.throws(() => rollDice(r.room));
});

test('쉬는 사람은 1턴 줄이고 건너뛴다', () => {
  let room = createGame({ players: people(3), board });
  room = { ...room, players: room.players.map((p) => (p.id === 'p2' ? { ...p, skipTurns: 1 } : p)) };
  room = nextTurn(rollDice(room, always(1)).room);
  assert.equal(currentPlayer(room).id, 'p3');
  assert.equal(room.players.find((p) => p.id === 'p2').skipTurns, 0);
  room = nextTurn(rollDice(room, always(1)).room);
  assert.equal(currentPlayer(room).id, 'p1');
  room = nextTurn(rollDice(room, always(1)).room);
  assert.equal(currentPlayer(room).id, 'p2', '다 쉬었으면 다시 차례가 온다');
});

test('말 2개로 번갈아 굴리면 언젠가 골에 간다', () => {
  let room = createGame({ players: people(2), board });
  let turns = 0;
  while (room.phase !== 'finished' && turns < 200) {
    const r = rollDice(room);
    room = r.room.phase === 'finished' ? r.room : nextTurn(r.room);
    turns++;
  }
  assert.equal(room.phase, 'finished');
  const winner = room.players.find((p) => p.id === room.winnerId);
  assert.equal(winner.position, 26);
});

// ---------- 2단계: 칸 효과와 카드 ----------

const game = (n = 4, more = {}) => createGame({ players: people(n), board, missions, penalties, ...more });
const put = (room, id, patch) => ({ ...room, players: room.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
// 첫 사람이 v를 굴려 도착한 칸의 효과까지
const land = (room, v) => applyCell(rollDice(room, always(v)).room);
// 벌칙칸(5번)에서 card번 카드를 target번 참가자 지명으로 뽑는다 (target이 null이면 지명 없음)
const drawPenalty = (room, id, target = null) => {
  const r = { ...room, penaltyCards: room.penaltyCards.map((c) => (c.id === id ? { ...c, target } : c)) };
  return pickCard({ ...dealCards(land(r, 5)), cardChoices: [id, 1, 2] }, 0);
};

test('카드 파일: 미션 30장(지명 10), 벌칙 30장(지명 10, 뒤로 8·쉬기 7·행동 15)', () => {
  assert.equal(missions.length, 30);
  assert.equal(penalties.length, 30);
  assert.equal(missions.filter((c) => c.named).length, 10);
  assert.equal(penalties.filter((c) => c.named).length, 10);
  const count = (e) => penalties.filter((c) => c.effect === e).length;
  assert.deepEqual([count('back'), count('rest'), count('act')], [8, 7, 15]);
  assert.ok(penalties.every((c) => c.effect === 'act' || (c.value >= 1 && c.text.startsWith(c.value + (c.effect === 'back' ? '칸' : '턴')))));
  for (const deck of [missions, penalties]) {
    assert.equal(new Set(deck.map((c) => c.id)).size, 30, 'id가 겹치지 않는다');
    assert.ok(deck.every((c) => c.text.trim().length > 0));
  }
});

test('지명 번호는 참가자 수 안에서만 정해지고, 지명 카드가 아니면 비어 있다', () => {
  for (const n of [2, 5, 8]) {
    const room = game(n);
    [...missions, ...penalties].forEach((c, i) => {
      const card = [...room.missionCards, ...room.penaltyCards][i];
      if (c.named) assert.ok(card.target >= 1 && card.target <= n);
      else assert.equal(card.target, null);
    });
  }
  assert.ok(game(4, { random: () => 0.999999 }).missionCards.every((c) => c.target === null || c.target === 4));
});

test('미션칸·벌칙칸에 서면 카드 뽑기를 기다리고, 뽑기 전에는 차례를 넘길 수 없다', () => {
  const m = land(game(), 1);
  assert.equal(m.phase, 'cardReady');
  assert.equal(m.cardKind, 'mission');
  assert.throws(() => nextTurn(m));
  assert.throws(() => rollDice(m));
  const p = land(game(), 5);
  assert.equal(p.cardKind, 'penalty');
  const dealt = dealCards(p);
  assert.equal(dealt.phase, 'cardPicking');
  assert.throws(() => nextTurn(dealt));
  assert.throws(() => dealCards(dealt));
});

test('앞으로칸: 그만큼 옮기고, 옮겨간 칸의 효과는 다시 실행하지 않는다', () => {
  const room = land(game(), 3); // 3번 칸: 앞으로 3 → 6번(미션칸)
  assert.equal(room.phase, 'effect');
  assert.deepEqual(room.effect, { kind: 'forward', playerId: 'p1', value: 3, from: 3, to: 6, path: [4, 5, 6] });
  assert.equal(room.players[0].position, 6);
  assert.equal(room.cardKind, null);
  const next = nextTurn(room);
  assert.equal(currentPlayer(next).id, 'p2');
  assert.equal(next.effect, null);
});

test('앞으로 효과로 골에 닿으면 골에서 멈추고 바로 끝난다', () => {
  const room = land(put(game(), 'p1', { position: 21 }), 1); // 22번 칸: 앞으로 5 → 골(26)
  assert.equal(room.phase, 'finished');
  assert.equal(room.winnerId, 'p1');
  assert.deepEqual(room.effect.path, [23, 24, 25, 26]);
});

test('카드는 서로 다른 3장이 펼쳐지고, 한 판 안에서는 뽑은 카드가 다시 나오지 않는다', () => {
  let room = game(2);
  const seen = [];
  for (let i = 0; i < 28; i++) {
    room = dealCards({ ...room, phase: 'cardReady', cardKind: 'mission' });
    assert.equal(new Set(room.cardChoices).size, 3);
    assert.ok(room.cardChoices.every((id) => !seen.includes(id)), '이미 뽑은 카드가 펼쳐졌다');
    room = pickCard(room, i % 3);
    seen.push(room.drawnCard.id);
  }
  assert.equal(new Set(seen).size, 28);
  assert.equal(room.used.penalty.length, 0, '미션과 벌칙 더미는 따로다');
  // 남은 카드가 2장뿐이면 쓴 카드까지 다시 섞는다
  room = dealCards({ ...room, phase: 'cardReady', cardKind: 'mission' });
  assert.equal(room.cardChoices.length, 3);
  assert.deepEqual(room.used.mission, []);
});

test('미션: "미션 시작"을 눌러야 60초를 세고, 60초가 지나야 다음 사람으로 넘어간다', () => {
  const drawn = pickCard(dealCards(land(game(), 1)), 0);
  assert.equal(drawn.phase, 'mission');
  assert.equal(drawn.missionEndsAt, null);
  assert.throws(() => nextTurn(drawn), /시작하지 않았어요/);
  const room = startMission(drawn, 1000);
  assert.equal(room.phase, 'mission');
  assert.throws(() => startMission(room, 2000), '두 번 시작하면 시간이 늘어난다');
  assert.equal(room.missionEndsAt, 61000);
  assert.equal(missionLeft(room, 1000), 60);
  assert.equal(missionLeft(room, 60001), 1);
  assert.equal(missionLeft(room, 70000), 0);
  assert.throws(() => nextTurn(room, 60999));
  const next = nextTurn(room, 61000);
  assert.equal(currentPlayer(next).id, 'p2');
  assert.equal(next.drawnCard, null);
  assert.equal(next.missionEndsAt, null);
});

test('멈춤과 다시: 멈춘 동안에는 시간이 흐르지 않고, 남은 시간부터 이어서 센다', () => {
  const ready = pickCard(dealCards(land(game(), 1)), 0);
  assert.throws(() => pauseMission(ready), '시작하기 전에는 멈출 것이 없다');
  assert.throws(() => resumeMission(ready));
  const run = startMission(ready, 1000);
  assert.throws(() => resumeMission(run), '세는 중에는 이어서 셀 것이 없다');
  const stop = pauseMission(run, 18500); // 17.5초 지남
  assert.equal(missionPaused(stop), true);
  assert.equal(missionReady(stop), false);
  assert.equal(missionLeft(stop, 18500), 43);
  assert.equal(missionLeft(stop, 9e9), 43, '아무리 기다려도 그대로');
  assert.throws(() => nextTurn(stop, 9e9), /아직 남았어요/);
  assert.throws(() => startMission(stop), '시작을 다시 누를 수는 없다');
  assert.throws(() => redrawCard(stop), '멈춰도 카드는 못 바꾼다');
  assert.throws(() => pauseMission(stop));
  const again = resumeMission(stop, 100000);
  assert.equal(missionPaused(again), false);
  assert.equal(again.missionEndsAt, 142500);
  assert.throws(() => nextTurn(again, 142499));
  const next = nextTurn(again, 142500);
  assert.equal(currentPlayer(next).id, 'p2');
  assert.deepEqual([next.missionEndsAt, next.missionPausedMs], [null, null]);
  assert.equal(pauseMission(run, 61000), run, '시간이 다 된 뒤에 눌린 멈춤은 아무 일도 하지 않는다');
});

test('초기화: 처음 시간으로 돌아가 멈춰 있고, 다시를 눌러야 센다', () => {
  const ready = pickCard(dealCards(land(game(), 1)), 0);
  assert.throws(() => resetMission(ready), /시작하지 않았어요/);
  const run = startMission(ready, 1000);
  // 세는 중, 멈춘 때, 시간이 다 된 뒤 모두 된다
  for (const room of [run, pauseMission(run, 30000)]) {
    const reset = resetMission(room);
    assert.equal(missionPaused(reset), true);
    assert.equal(missionLeft(reset, 9e9), 60);
    assert.throws(() => redrawCard(reset), '이미 시작한 미션은 카드를 못 바꾼다');
    assert.throws(() => nextTurn(reset, 9e9));
    assert.equal(resumeMission(reset, 5000).missionEndsAt, 65000);
    assert.equal(reset.drawnCard, ready.drawnCard, '카드는 그대로');
  }
});

test('예전에 저장한 방에는 멈춘 시간 칸이 없어도 이어진다', () => {
  const { missionPausedMs, ...old } = pickCard(dealCards(land(game(), 1)), 0);
  assert.equal(missionPausedMs, null);
  assert.equal(missionReady(old), true);
  const run = startMission(old, 1000);
  assert.equal(missionLeft(run, 21000), 40);
  assert.equal(missionLeft(pauseMission(run, 21000)), 40);
  assert.equal(currentPlayer(nextTurn(run, 61000)).id, 'p2');
});

test('다시 뽑기: 시작하기 전에만 되고, 안 하기로 한 카드는 다시 나오지 않는다', () => {
  let room = pickCard(dealCards(land(game(), 1)), 0);
  const seen = [room.drawnCard.id];
  for (let i = 0; i < 27; i++) {
    room = redrawCard(room);
    assert.equal(room.phase, 'cardPicking');
    assert.equal(room.cardKind, 'mission');
    assert.deepEqual([room.drawnCard, room.doerId, room.missionEndsAt], [null, null, null]);
    assert.ok(room.cardChoices.every((id) => !seen.includes(id)), '안 하기로 한 카드가 또 나왔다');
    room = pickCard(room, 0);
    seen.push(room.drawnCard.id);
  }
  assert.equal(currentPlayer(room).id, 'p1', '다시 뽑아도 차례는 그대로');
  assert.equal(redrawCard(room).cardChoices.length, 3, '카드가 모자라면 다시 섞는다');
  assert.throws(() => redrawCard(startMission(room)), '시작한 뒤에는 못 바꾼다');
  assert.throws(() => redrawCard(drawPenalty(game(), 5)), '벌칙은 다시 뽑을 수 없다');
});

test('지명 미션은 지명된 번호의 참가자가 한다', () => {
  const r = dealCards(land(game(), 1));
  const named = { ...r, missionCards: r.missionCards.map((c) => (c.id === 21 ? { ...c, target: 3 } : c)), cardChoices: [21, 1, 2] };
  assert.equal(pickCard(named, 0).doerId, 'p3');
  assert.equal(pickCard(named, 1).doerId, 'p1', '지명이 없으면 뽑은 사람');
  assert.throws(() => pickCard(named, 3));
});

test('벌칙 뒤로: 뽑은 사람이 뒤로 가고, 출발보다 뒤로는 가지 않는다', () => {
  const room = drawPenalty(game(), 5); // 4칸 뒤로
  assert.equal(room.phase, 'effect');
  assert.deepEqual(room.effect, { kind: 'back', playerId: 'p1', value: 4, from: 5, to: 1, path: [4, 3, 2, 1] });
  assert.equal(nextTurn(room).players[0].position, 1);
  const other = drawPenalty(put(game(), 'p2', { position: 1 }), 25, 2); // 3칸 뒤로, 2번 지명
  assert.deepEqual(other.effect.path, [0]);
  const atStart = drawPenalty(game(), 25, 2);
  assert.deepEqual(atStart.effect.path, [], '출발 칸이면 그대로');
  assert.equal(atStart.players[1].position, 0);
});

test('지명 벌칙은 지명된 사람에게만 적용된다', () => {
  const room = drawPenalty(put(game(), 'p3', { position: 10 }), 23, 3); // 2칸 뒤로, 3번 지명
  assert.equal(room.doerId, 'p3');
  assert.equal(playerById(room, 'p3').position, 8);
  assert.equal(playerById(room, 'p1').position, 5, '뽑은 사람은 그대로');
  const self = drawPenalty(game(), 23, 1);
  assert.equal(self.doerId, 'p1');
  assert.equal(playerById(self, 'p1').position, 3, '본인이 지명되면 본인이 한다');
});

test('벌칙 쉬기: 적힌 턴 수만큼 차례를 건너뛰고, 건너뛴 사람을 알려 준다', () => {
  let room = drawPenalty(game(3), 8); // p1이 2턴 쉬기
  assert.equal(playerById(room, 'p1').skipTurns, 2);
  const turns = [];
  for (let i = 0; i < 6; i++) {
    room = nextTurn(room);
    turns.push([currentPlayer(room).id, room.skipped]);
    room = { ...room, phase: 'moving' };
  }
  assert.deepEqual(turns, [
    ['p2', []],
    ['p3', []],
    ['p2', [{ playerId: 'p1', left: 1 }]],
    ['p3', []],
    ['p2', [{ playerId: 'p1', left: 0 }]],
    ['p3', []],
  ]);
  assert.equal(currentPlayer(nextTurn(room)).id, 'p1', '다 쉬었으면 다시 차례가 온다');
  const named = drawPenalty(game(3), 21, 2); // 1턴 쉬기, 2번 지명
  assert.equal(currentPlayer(nextTurn(named)).id, 'p3');
});

test('행동 벌칙: 말은 그대로이고, 끝내면 다음 사람', () => {
  const room = drawPenalty(game(), 11);
  assert.deepEqual(room.effect, { kind: 'act', playerId: 'p1', value: 0 });
  assert.equal(room.players[0].position, 5);
  assert.equal(currentPlayer(nextTurn(room)).id, 'p2');
});

test('카드까지 넣어 처음부터 끝까지: 언젠가 누가 골에 간다', () => {
  for (let n = 2; n <= 8; n += 3) {
    let room = game(n);
    let turns = 0;
    while (room.phase !== 'finished' && turns < 2000) {
      room = rollDice(room).room;
      if (room.phase === 'moving') room = applyCell(room);
      if (room.phase === 'cardReady') room = pickCard(dealCards(room), turns % 3);
      if (room.phase === 'mission') room = startMission(room, 0);
      if (room.phase !== 'finished') room = nextTurn(room, 60000);
      turns++;
    }
    assert.equal(room.phase, 'finished');
    assert.equal(playerById(room, room.winnerId).position, 26);
  }
});

// ---- 3단계: 순서와 순위 ----

test('시작: 순서를 섞어도 모두 한 번씩만 들어 있고, 참가자 번호는 그대로다', () => {
  for (let n = 2; n <= 8; n++) {
    const before = game(n);
    const room = startGame(before);
    assert.deepEqual([...room.order].sort(), before.players.map((p) => p.id).sort());
    assert.deepEqual(room.players.map((p) => p.num), Array.from({ length: n }, (_, i) => i + 1));
    assert.equal(currentPlayer(room).id, room.order[0]);
    assert.deepEqual(before.order, before.players.map((p) => p.id), '원래 방은 그대로');
  }
});

test('순서는 골고루 섞인다 (3명이면 6가지가 비슷하게 나온다)', () => {
  const seen = {};
  const base = game(3);
  for (let i = 0; i < 6000; i++) {
    const key = startGame(base).order.join();
    seen[key] = (seen[key] ?? 0) + 1;
  }
  assert.equal(Object.keys(seen).length, 6);
  for (const c of Object.values(seen)) assert.ok(c > 800 && c < 1200, '한 가지가 ' + c + '번');
});

test('섞인 순서대로 차례가 돈다', () => {
  let room = { ...startGame(game(4)), order: ['p3', 'p1', 'p4', 'p2'] };
  const turns = [];
  for (let i = 0; i < 5; i++) {
    turns.push(currentPlayer(room).id);
    room = nextTurn(rollDice(room, always(1)).room);
  }
  assert.deepEqual(turns, ['p3', 'p1', 'p4', 'p2', 'p3']);
});

test('한 판 더: 모두 출발로 돌아가고 쓴 카드도 비우지만, 지명 번호는 그대로다', () => {
  const base = game(4);
  const ended = {
    ...base,
    players: base.players.map((p, i) => ({ ...p, position: [26, 24, 24, 15][i], skipTurns: i })),
    phase: 'finished',
    winnerId: 'p1',
    used: { mission: [1, 2, 3], penalty: [4] },
    turnIndex: 2,
  };
  const again = startGame(ended);
  assert.ok(again.players.every((p) => p.position === 0 && p.skipTurns === 0));
  assert.deepEqual([again.phase, again.winnerId, again.turnIndex], ['waiting', null, 0]);
  assert.deepEqual(again.used, { mission: [], penalty: [] });
  assert.deepEqual(again.missionCards, base.missionCards);
  assert.deepEqual(again.penaltyCards, base.penaltyCards);
  assert.equal(ended.players[0].position, 26, '원래 방은 그대로');
});

test('순위: 남은 칸이 적은 순서, 같은 칸이면 같은 등수이고 그만큼 건너뛴다 (1, 2, 2, 4)', () => {
  const at = (...pos) => {
    const base = game(pos.length);
    return rankPlayers({ ...base, players: base.players.map((p, i) => ({ ...p, position: pos[i] })) });
  };
  assert.deepEqual(at(26, 24, 24, 15), [
    { playerId: 'p1', position: 26, left: 0, rank: 1 },
    { playerId: 'p2', position: 24, left: 2, rank: 2 },
    { playerId: 'p3', position: 24, left: 2, rank: 2 },
    { playerId: 'p4', position: 15, left: 11, rank: 4 },
  ]);
  assert.deepEqual(at(3, 10, 26, 0).map((r) => [r.playerId, r.rank]), [['p3', 1], ['p2', 2], ['p1', 3], ['p4', 4]]);
  assert.deepEqual(at(0, 26, 0, 0, 0).map((r) => r.rank), [1, 2, 2, 2, 2]);
});

test('4명 한 판: 섞고 시작해서 끝까지 가면 골인한 사람만 1등이다', () => {
  let room = startGame(game(4));
  for (let i = 0; i < 2000 && room.phase !== 'finished'; i++) {
    room = rollDice(room).room;
    if (room.phase === 'moving') room = applyCell(room);
    if (room.phase === 'cardReady') room = pickCard(dealCards(room), i % 3);
    if (room.phase === 'mission') room = startMission(room, 0);
    if (room.phase !== 'finished') room = nextTurn(room, 60000);
  }
  const ranks = rankPlayers(room);
  assert.deepEqual(ranks.filter((r) => r.rank === 1).map((r) => r.playerId), [room.winnerId]);
  assert.equal(ranks.length, 4);
});
