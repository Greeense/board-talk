// 게임 화면 (1단계: 보드판과 주사위).
// 왼쪽 순서 목록, 가운데 3D 보드판, 그 위에 겹친 버튼과 팝업.
// 규칙은 game.js가 정하고, 3D 장면(BoardScene)과 주사위(DiceView)는 그 결과를 보여 주기만 한다.
import { html, useState, useRef, wait } from '../lib.js';
import { createGame, rollDice, nextTurn, currentPlayer, goalIndex } from '../game/game.js';
import { BoardView } from '../components/BoardView.js';
import { TurnList } from '../components/TurnList.js';
import { DicePopup } from '../components/DicePopup.js';
import { GoalPopup } from '../components/GoalPopup.js';

const INTRO_MS = 2000; // 시작할 때 맵 전체를 보여 주는 시간
const RESULT_MS = 1300; // 나온 숫자 면을 정면으로 돌린 뒤 보여 주는 시간
const ARRIVE_MS = 600; // 도착한 칸을 보여 주고 다음 사람에게 가기 전

export const DiceIcon = () => html`
  <svg width="56" height="56" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="#FFFFFF" stroke-width="2"></rect>
    <circle cx="8" cy="8" r="1.6" fill="#FFFFFF"></circle><circle cx="16" cy="8" r="1.6" fill="#FFFFFF"></circle>
    <circle cx="12" cy="12" r="1.6" fill="#FFFFFF"></circle><circle cx="8" cy="16" r="1.6" fill="#FFFFFF"></circle>
    <circle cx="16" cy="16" r="1.6" fill="#FFFFFF"></circle>
  </svg>
`;

export function Game({ map, cells, people, quality, debug, onRestart }) {
  const [room, setRoom] = useState(() => createGame({ players: people, board: cells, mapId: map.id }));
  const [live, setLive] = useState({}); // 말이 움직이는 동안의 칸 번호
  const [dice, setDice] = useState(null); // 주사위 창: null | { phase: 'ready' | 'rolling' | 'result', value }
  const [overview, setOverview] = useState(true);
  const [intro, setIntro] = useState(true);
  const [busy, setBusy] = useState(true); // 시작 소개나 말 이동 중에는 주사위 버튼을 숨김
  const [goalShown, setGoalShown] = useState(false);
  const sceneRef = useRef(null);
  const diceRef = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const forceRef = useRef(null); // 확인용(#debug): 다음 주사위 숫자 정하기

  const me = currentPlayer(room);
  const personOf = (id) => people.find((p) => p.id === id);
  const positions = Object.fromEntries(room.players.map((p) => [p.id, live[p.id] ?? p.position]));
  const finished = room.phase === 'finished';

  // 3D 장면이 준비되면: 맵 전체를 2초쯤 보여 준 뒤 첫 사람 말로 다가간다
  const onReady = (scene) => {
    sceneRef.current = scene;
    scene.overview();
    scene.snap();
    setTimeout(() => {
      if (sceneRef.current !== scene) return;
      const first = currentPlayer(roomRef.current);
      scene.setTurn(first.id);
      scene.follow(first.id);
      setOverview(false);
      setIntro(false);
      setBusy(false);
    }, INTRO_MS);
  };

  // "주사위 굴리기" 버튼: 전체보기 중이었으면 차례로 돌아가고, 주사위 창을 연다
  const openDice = () => {
    if (busy || dice || roomRef.current.phase !== 'waiting') return;
    if (overview) {
      sceneRef.current.follow(currentPlayer(roomRef.current).id);
      setOverview(false);
    }
    setDice({ phase: 'ready', value: null });
  };

  // 주사위를 누르면: 숫자는 game.js가 정하고 → 3D 주사위가 그 숫자로 멈추고
  // → 나온 숫자 면을 화면 정면으로 돌려 보여 준 뒤 → 말이 한 칸씩 점프
  const roll = async () => {
    if (!dice || dice.phase !== 'ready') return;
    const forced = forceRef.current;
    forceRef.current = null;
    const before = roomRef.current;
    const who = currentPlayer(before);
    const r = rollDice(before, forced ? () => (forced - 1) / 6 + 0.01 : Math.random);
    setDice({ phase: 'rolling', value: r.value });
    await diceRef.current?.roll(r.value);
    setDice({ phase: 'result', value: r.value });
    await diceRef.current?.showFront();
    await wait(RESULT_MS);
    setDice(null);
    setBusy(true);
    const scene = sceneRef.current;
    scene.follow(who.id);
    setOverview(false);
    await scene.movePawn(who.id, r.path, (cell) => setLive((m) => ({ ...m, [who.id]: cell })));
    setLive({});
    if (r.room.phase === 'finished') {
      setRoom(r.room);
      scene.setTurn(null);
      scene.overview();
      setOverview(true);
      await wait(1200);
      setGoalShown(true);
      return;
    }
    await wait(ARRIVE_MS);
    const next = nextTurn(r.room);
    setRoom(next);
    const nid = currentPlayer(next).id;
    scene.setTurn(nid);
    scene.follow(nid);
    setBusy(false);
  };

  // "맵 전체보기" ↔ "차례로 돌아가기"
  const toggleOverview = () => {
    const scene = sceneRef.current;
    if (!scene || dice) return;
    if (overview) scene.follow(currentPlayer(roomRef.current).id);
    else scene.overview();
    setOverview(!overview);
  };

  if (debug) {
    window.boardTalk = {
      room: () => roomRef.current,
      scene: () => sceneRef.current,
      nextDice: (v) => (forceRef.current = v),
      state: () => ({ dice, busy, overview, intro, goalShown }),
    };
  }

  return html`
    <div className="game">
      <aside className="side">
        <div className="brand">
          <span className="brand-badge"><${DiceIcon} /></span>
          <span>
            <b>수다 보드게임</b>
            <small>${map.name} · ${people.length}명</small>
          </span>
        </div>
        <${TurnList} people=${people} positions=${positions} currentId=${finished ? null : me.id} goal=${goalIndex(room)} />
      </aside>

      <main className="board-area" aria-label="보드판">
        <${BoardView} map=${map} cells=${cells} people=${people} quality=${quality} onReady=${onReady} />
        ${intro && html`<div className="toast">게임 시작! 첫 차례는 ${me.name}님</div>`}
        ${!intro &&
        !finished &&
        html`<button type="button" className="btn btn-white map-btn" onClick=${toggleOverview} disabled=${!!dice}>
          ${overview ? '차례로 돌아가기' : '맵 전체보기'}
        </button>`}
        ${!busy &&
        !dice &&
        !finished &&
        html`<button type="button" className="btn btn-red roll-btn" onClick=${openDice}>
          <${DiceIcon} />
          <span className="roll-text"><small>${me.name}님 차례</small><b>주사위 굴리기</b></span>
        </button>`}
      </main>

      ${dice &&
      html`<${DicePopup} person=${personOf(me.id)} phase=${dice.phase} value=${dice.value} onRoll=${roll} viewRef=${diceRef} quality=${quality} />`}
      ${goalShown && html`<${GoalPopup} person=${personOf(room.winnerId)} onRestart=${onRestart} />`}
    </div>
  `;
}
