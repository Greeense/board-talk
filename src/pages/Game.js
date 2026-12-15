// 게임 화면 (1단계: 보드판과 주사위, 2단계: 칸 효과와 카드).
// 왼쪽 순서 목록, 가운데 3D 보드판, 그 위에 겹친 버튼과 팝업.
// 규칙은 game.js가 정하고, 3D 장면(BoardScene)과 주사위(DiceView)는 그 결과를 보여 주기만 한다.
import { html, useState, useRef, wait } from '../lib.js';
import {
  createGame, rollDice, applyCell, dealCards, pickCard, nextTurn,
  currentPlayer, playerById, goalIndex, deckOf, cardById,
} from '../game/game.js';
import { BoardView } from '../components/BoardView.js';
import { TurnList } from '../components/TurnList.js';
import { DicePopup } from '../components/DicePopup.js';
import { CardDrawPopup } from '../components/CardDrawPopup.js';
import { CardPicker, SHUFFLE_MS, FLIP_MS } from '../components/CardPicker.js';
import { MissionPopup } from '../components/MissionPopup.js';
import { EffectPopup, effectNotice, restingNotice } from '../components/EffectPopup.js';
import { GoalPopup } from '../components/GoalPopup.js';
import { KINDS, kindVars } from '../components/kinds.js';

const INTRO_MS = 2000; // 시작할 때 맵 전체를 보여 주는 시간
const RESULT_MS = 1300; // 나온 숫자 면을 정면으로 돌린 뒤 보여 주는 시간
const ARRIVE_MS = 600; // 도착한 칸을 보여 주고 다음 일로 넘어가기 전
const EFFECT_MS = 2000; // 효과 팝업(앞으로·뒤로·쉬기·쉬는 차례)을 보여 주는 시간

export const DiceIcon = () => html`
  <svg width="56" height="56" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="#FFFFFF" stroke-width="2"></rect>
    <circle cx="8" cy="8" r="1.6" fill="#FFFFFF"></circle><circle cx="16" cy="8" r="1.6" fill="#FFFFFF"></circle>
    <circle cx="12" cy="12" r="1.6" fill="#FFFFFF"></circle><circle cx="8" cy="16" r="1.6" fill="#FFFFFF"></circle>
    <circle cx="16" cy="16" r="1.6" fill="#FFFFFF"></circle>
  </svg>
`;

const CardIcon = () => html`
  <svg width="56" height="56" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round">
    <rect x="3.5" y="5" width="10" height="14" rx="2" transform="rotate(-10 8.5 12)"></rect>
    <rect x="10.5" y="5" width="10" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.35" transform="rotate(8 15.5 12)"></rect>
  </svg>
`;

export function Game({ map, cells, people, missions, penalties, missionSeconds, quality, debug, onRestart }) {
  const [room, setRoom] = useState(() =>
    createGame({ players: people, board: cells, mapId: map.id, missions, penalties, missionSeconds }),
  );
  const [live, setLive] = useState({}); // 말이 움직이는 동안의 칸 번호
  const [dice, setDice] = useState(null); // 주사위 창: null | { phase: 'ready' | 'rolling' | 'result', value }
  // 카드 창: null | { step: 'draw'(뽑기 팝업) | 'later'(X로 닫아 둠) | 'shuffle' | 'pick' | 'flip', picked }
  const [card, setCard] = useState(null);
  const [notice, setNotice] = useState(null); // 효과 팝업에 보여 줄 글 (EffectPopup.js)
  const [restingId, setRestingId] = useState(null); // "쉬는 중"이라고 알려 주는 사람
  const [overview, setOverview] = useState(true);
  const [intro, setIntro] = useState(true);
  const [busy, setBusy] = useState(true); // 시작 소개나 말 이동 중에는 주사위 버튼을 숨김
  const [goalShown, setGoalShown] = useState(false);
  const sceneRef = useRef(null);
  const diceRef = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const forceRef = useRef(null); // 확인용(#debug): 다음 주사위 숫자 정하기
  const forceCardsRef = useRef(null); // 확인용(#debug): 다음에 펼칠 카드 3장 정하기

  const me = currentPlayer(room);
  const personOf = (id) => people.find((p) => p.id === id);
  const positions = Object.fromEntries(room.players.map((p) => [p.id, live[p.id] ?? p.position]));
  const skips = Object.fromEntries(room.players.map((p) => [p.id, p.skipTurns]));
  const finished = room.phase === 'finished';
  const inMission = room.phase === 'mission';
  const popupOpen = !!dice || !!notice || inMission || (!!card && card.step !== 'later');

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
    await walk(who.id, r.path);
    if (r.room.phase === 'finished') return finish(r.room);
    setRoom(r.room);
    setLive({});
    await wait(ARRIVE_MS);
    // 도착한 칸의 효과
    const next = applyCell(r.room);
    if (next.phase === 'cardReady') {
      setRoom(next);
      setCard({ step: 'draw' });
      return undefined;
    }
    return next.effect ? playEffect(next) : endTurn(next);
  };

  // 말을 칸 목록대로 움직인다. 화면은 그 말을 따라간다.
  const walk = async (id, path) => {
    const scene = sceneRef.current;
    scene.follow(id);
    setOverview(false);
    await scene.movePawn(id, path, (cell) => setLive((m) => ({ ...m, [id]: cell })));
  };

  // 누가 골인: 맵 전체를 보여 준 뒤 골인 화면
  const finish = async (end) => {
    setRoom(end);
    setLive({});
    const scene = sceneRef.current;
    scene.setTurn(null);
    scene.overview();
    setOverview(true);
    await wait(1200);
    setGoalShown(true);
  };

  // 차례 넘기기: 쉬는 사람은 "쉬는 중"을 잠깐 보여 주고 건너뛴다
  const endTurn = async (done) => {
    const scene = sceneRef.current;
    const next = nextTurn(done);
    setRoom(next);
    setLive({});
    setOverview(false);
    for (const s of next.skipped) {
      scene.setTurn(s.playerId);
      scene.follow(s.playerId);
      setRestingId(s.playerId);
      setNotice(restingNotice(personOf(s.playerId), s.left));
      await wait(EFFECT_MS);
    }
    setNotice(null);
    setRestingId(null);
    const nid = currentPlayer(next).id;
    scene.setTurn(nid);
    scene.follow(nid);
    setBusy(false);
  };

  // 효과 보여 주기: 팝업 → (앞으로·뒤로면) 말 이동 → 다음 사람. 행동 벌칙은 "완료"를 기다린다.
  // 지명 벌칙으로 다른 사람 말이 움직이면 화면이 그 말로 갔다가, 다음 차례인 사람에게 돌아온다.
  const playEffect = async (next) => {
    const e = next.effect;
    // 규칙에서는 이미 옮겼지만, 순서 목록은 말이 움직일 때 바뀌게 지금 자리를 붙잡아 둔다
    if (e.path) setLive({ [e.playerId]: e.from });
    setRoom(next.phase === 'finished' ? { ...next, phase: 'effect' } : next);
    setNotice(effectNotice({ effect: e, card: next.drawnCard, doer: personOf(e.playerId), goal: goalIndex(next) }));
    if (e.kind === 'act') return undefined;
    sceneRef.current.follow(e.playerId);
    setOverview(false);
    await wait(EFFECT_MS);
    setNotice(null);
    if (e.path?.length) {
      await walk(e.playerId, e.path);
      if (next.phase === 'finished') return finish(next);
      await wait(ARRIVE_MS);
    }
    return endTurn(next);
  };

  const finishAct = () => {
    setNotice(null);
    endTurn(roomRef.current);
  };

  // 카드 뽑기 팝업을 X로 닫았다가, 보드 아래 버튼으로 다시 열기
  const openDraw = () => {
    if (overview) {
      sceneRef.current.follow(currentPlayer(roomRef.current).id);
      setOverview(false);
    }
    setCard({ step: 'draw' });
  };

  // 뽑기: 펼칠 3장은 game.js가 정하고 → 30장 섞는 모습 → 3장 펼치기
  const draw = async () => {
    const dealt = dealCards(roomRef.current);
    if (forceCardsRef.current) {
      dealt.cardChoices = forceCardsRef.current;
      forceCardsRef.current = null;
    }
    setRoom(dealt);
    setCard({ step: 'shuffle' });
    await wait(SHUFFLE_MS);
    setCard({ step: 'pick' });
  };

  // 한 장 고르기: 카드를 뒤집어 보여 준 뒤 적용한다 (미션 60초는 미션 팝업이 뜰 때부터 센다)
  const pick = async (index) => {
    setCard({ step: 'flip', picked: index });
    await wait(FLIP_MS);
    const next = pickCard(roomRef.current, index);
    setCard(null);
    if (next.phase === 'mission') setRoom(next);
    else playEffect(next);
  };

  // "맵 전체보기" ↔ "차례로 돌아가기"
  const toggleOverview = () => {
    const scene = sceneRef.current;
    if (!scene || popupOpen) return;
    if (overview) scene.follow(currentPlayer(roomRef.current).id);
    else scene.overview();
    setOverview(!overview);
  };

  if (debug) {
    window.boardTalk = {
      room: () => roomRef.current,
      scene: () => sceneRef.current,
      nextDice: (v) => (forceRef.current = v),
      nextCards: (ids) => (forceCardsRef.current = ids),
      state: () => ({ dice, card, notice, restingId, busy, overview, intro, goalShown }),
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
        <${TurnList} people=${people} positions=${positions} skips=${skips} currentId=${finished ? null : me.id} restingId=${restingId} goal=${goalIndex(room)} />
      </aside>

      <main className="board-area" aria-label="보드판">
        <${BoardView} map=${map} cells=${cells} people=${people} quality=${quality} onReady=${onReady} />
        ${intro && html`<div className="toast">게임 시작! 첫 차례는 ${me.name}님</div>`}
        ${!intro &&
        !finished &&
        html`<button type="button" className="btn btn-white map-btn" onClick=${toggleOverview} disabled=${popupOpen}>
          ${overview ? '차례로 돌아가기' : '맵 전체보기'}
        </button>`}
        ${!busy &&
        !dice &&
        !finished &&
        html`<button type="button" className="btn btn-red roll-btn" onClick=${openDice}>
          <${DiceIcon} />
          <span className="roll-text"><small>${me.name}님 차례</small><b>주사위 굴리기</b></span>
        </button>`}
        ${card?.step === 'later' &&
        html`<button type="button" className="btn btn-kind roll-btn" style=${kindVars(room.cardKind)} onClick=${openDraw}>
          <${CardIcon} />
          <span className="roll-text"><small>${me.name}님 차례</small><b>${KINDS[room.cardKind].name}카드 뽑기</b></span>
        </button>`}
      </main>

      ${dice &&
      html`<${DicePopup} person=${personOf(me.id)} phase=${dice.phase} value=${dice.value} onRoll=${roll} viewRef=${diceRef} quality=${quality} />`}
      ${card?.step === 'draw' &&
      html`<${CardDrawPopup} kind=${room.cardKind} person=${personOf(me.id)} onDraw=${draw} onClose=${() => setCard({ step: 'later' })} />`}
      ${card &&
      ['shuffle', 'pick', 'flip'].includes(card.step) &&
      html`<${CardPicker}
        kind=${room.cardKind}
        step=${card.step}
        picked=${card.picked}
        cards=${room.cardChoices.map((id) => cardById(room, room.cardKind, id))}
        left=${deckOf(room, room.cardKind).length - room.used[room.cardKind].length}
        person=${personOf(me.id)}
        people=${people}
        onPick=${pick}
      />`}
      ${inMission &&
      html`<${MissionPopup}
        key=${room.missionEndsAt}
        card=${room.drawnCard}
        cell=${playerById(room, me.id).position}
        drawer=${personOf(me.id)}
        doer=${personOf(room.doerId)}
        endsAt=${room.missionEndsAt}
        seconds=${room.missionSeconds}
        onEnd=${() => endTurn(roomRef.current)}
      />`}
      ${notice && html`<${EffectPopup} notice=${notice} onDone=${finishAct} />`}
      ${goalShown && html`<${GoalPopup} person=${personOf(room.winnerId)} onRestart=${onRestart} />`}
    </div>
  `;
}
