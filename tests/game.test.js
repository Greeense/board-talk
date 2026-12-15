// game.js 규칙 테스트. 실행: node --test (프로젝트 폴더에서)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, rollDie, rollDice, nextTurn, currentPlayer, goalIndex } from '../src/game/game.js';

const board = JSON.parse(readFileSync(new URL('../src/data/board.json', import.meta.url), 'utf8')).cells;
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
