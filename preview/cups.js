// 컵 말 미리보기. 게임과 따로 열어 보는 화면이다: http://localhost:8000/preview/cups.html
// 컵 8개의 모양·색·내용물을 바꿔 보고, 실제 보드판 위에서 어떻게 보이는지 확인한다. 여기서 고른 것은 저장하지 않는다.
import * as THREE from 'three';
import { createCupPawn } from '../src/scene/cup.js';
import { buildBoard } from '../src/scene/board.js';
import { TURN_RING } from '../src/scene/looks.js';
import { SAMPLE_PLAYERS, samplePlayers } from '../src/data/players.js';
import { DRINKS } from '../src/data/drinks.js';
import { mountStage, onStageResize, pixelRatio, STAGE_W, STAGE_H } from '../src/stage.js';

const PANEL = 290; // 아래 고르는 칸 높이 (px). 그림을 그만큼 위로 올린다.
const CROWD_CELL = 8;
const rad = THREE.MathUtils.degToRad;
const $ = (id) => document.getElementById(id);

const people = samplePlayers(8).map((p, i) => ({ ...p, drink: DRINKS[i].id }));
let chosen = 0;
let mode = 'row';

mountStage($('stage'));
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, STAGE_W / STAGE_H, 0.5, 300);
camera.setViewOffset(STAGE_W, STAGE_H, 0, PANEL / 2, STAGE_W, STAGE_H);
const resize = () => {
  renderer.setPixelRatio(pixelRatio('high'));
  renderer.setSize(STAGE_W, STAGE_H, false);
};
resize();
onStageResize(resize);

// 조명은 게임 장면(scene.js)과 같다
scene.add(new THREE.HemisphereLight('#FFFFFF', '#7FA36F', 1.6));
const sun = new THREE.DirectionalLight('#FFFFFF', 2.2);
sun.position.set(-9, 22, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun);

const load = (path) => fetch(new URL(path, import.meta.url)).then((r) => r.json());
const [boardData, map] = await Promise.all([load('../src/data/board.json'), load('../src/data/maps/field.json')]);
scene.background = new THREE.Color(map.sky);
const board = buildBoard(map, boardData.cells, renderer);
scene.add(board.group);
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#BFDDA8' }));
floor.receiveShadow = true;
scene.add(floor);
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.66, 0.82, 40).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: TURN_RING, transparent: true, opacity: 0.9, depthWrite: false }),
);
scene.add(ring);

const pawns = people.map(() => null);
function build(i) {
  if (pawns[i]) {
    scene.remove(pawns[i].root);
    pawns[i].dispose();
  }
  pawns[i] = { ...createCupPawn(people[i], renderer), jump: pawns[i]?.jump ?? null, nextBlink: Math.random() * 4 };
  scene.add(pawns[i].root);
  place(i);
}

// 게임의 "한 칸에 8명" 자리와 크기 (scene.js의 slotOffsets, crowdSize와 같은 값)
const CROWD_SCALE = 0.72;
function crowdSpot(i) {
  const s = Math.min(0.51 * CROWD_SCALE * 2.3, 2.2 / 4);
  const back = i < 4;
  return [((i % 4) - 1.5) * s + (back ? -s / 4 : s / 4), back ? -0.42 : 0.42];
}
function place(i) {
  const root = pawns[i].root;
  root.scale.setScalar(mode === 'crowd' ? CROWD_SCALE : 1);
  if (mode === 'game') root.position.copy(board.cellTop(i + 1));
  else if (mode === 'crowd') {
    const [x, z] = crowdSpot(i);
    root.position.copy(board.cellTop(CROWD_CELL)).add(new THREE.Vector3(x, 0, z));
  } else root.position.set((i - 3.5) * 1.95, 0, 0);
}

const view = { target: new THREE.Vector3(), dist: 24, elev: rad(12) };
function goal() {
  const at = pawns[chosen].root.position;
  if (mode === 'one') return { target: new THREE.Vector3(at.x, 1.75, at.z), dist: 8.2, elev: rad(20) };
  if (mode === 'game') return { target: at.clone().setY(at.y + 0.4), dist: 15, elev: rad(50) }; // 게임의 따라가기 카메라
  if (mode === 'crowd') return { target: board.cellTop(CROWD_CELL).setY(0.8), dist: 15, elev: rad(50) };
  return { target: new THREE.Vector3(0, 1.75, 0), dist: 14.4, elev: rad(16) };
}

const MODES = [['row', '나란히'], ['one', '하나 크게'], ['game', '게임 화면 각도'], ['crowd', '한 칸에 8명']];
function setMode(next) {
  mode = next;
  board.group.visible = mode === 'game' || mode === 'crowd';
  floor.visible = !board.group.visible;
  people.forEach((_, i) => place(i));
  draw();
}

function button(className, label, on, act) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className + (on ? ' on' : '');
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', label);
  b.addEventListener('click', act);
  return b;
}
function draw() {
  const me = people[chosen];
  $('modes').replaceChildren(...MODES.map(([id, label]) => {
    const b = button('', label, id === mode, () => setMode(id));
    b.textContent = label;
    return b;
  }));
  $('people').replaceChildren(...people.map((p, i) => {
    const b = button('round', p.name, i === chosen, () => { chosen = i; draw(); });
    b.textContent = p.initial;
    b.style.background = p.color;
    return b;
  }));
  $('colors').replaceChildren(...SAMPLE_PLAYERS.map((c, k) => {
    const b = button('round', k + 1 + '번 색', c.color === me.color, () => setColor(c));
    b.style.background = c.color;
    return b;
  }));
  $('drinks').replaceChildren(...DRINKS.map((d) => {
    const b = button('drink', d.name, d.id === me.drink, () => { me.drink = d.id; build(chosen); draw(); });
    const dot = document.createElement('i');
    dot.style.background = d.color;
    b.append(dot, d.name);
    return b;
  }));
}
// 색은 서로 겹치지 않게: 다른 사람이 쓰던 색을 고르면 둘이 바꾼다
function setColor({ color, base }) {
  const me = people[chosen];
  const other = people.findIndex((p) => p.color === color);
  if (other === chosen) return;
  if (other >= 0) {
    Object.assign(people[other], { color: me.color, base: me.base });
    build(other);
  }
  Object.assign(me, { color, base });
  build(chosen);
  draw();
}
$('jump').addEventListener('click', () => {
  const who = mode === 'one' || mode === 'game' ? [chosen] : people.map((_, i) => i);
  who.forEach((i, k) => (pawns[i].jump = { t: -k * 0.12 }));
});

people.forEach((_, i) => build(i));
setMode('row');
Object.assign(view, goal());

const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.1);
  const now = timer.getElapsed();
  pawns.forEach((p, i) => {
    p.root.visible = mode !== 'one' || i === chosen; // "하나 크게"는 고른 컵만
    // 가끔 눈 깜빡
    const since = now - p.nextBlink;
    p.blink(since > 0 && since < 0.16 ? Math.sin((since / 0.16) * Math.PI) : 0);
    if (since > 0.16) p.nextBlink = now + 2 + Math.random() * 4;
    // 점프: 팔을 들고 뛰었다가, 내려앉을 때 살짝 납작해진다 (게임의 한 칸 점프와 같은 높이)
    let arms = 0.06 * Math.sin(now * 2 + i);
    let squash = 0;
    let y = 0;
    if (p.jump) {
      p.jump.t += dt / 0.5;
      const t = p.jump.t;
      if (t >= 1.25) p.jump = null;
      else if (t > 0) {
        const up = t < 1 ? 4 * t * (1 - t) : 0;
        y = up * 0.9;
        arms = up;
        squash = Math.max(0, 1 - Math.abs(t - 1.03) / 0.2) * 0.16;
      }
    }
    p.hop.position.y = y;
    p.hop.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    p.raiseArms(arms);
  });
  const sel = pawns[chosen].root;
  ring.position.copy(sel.position).setY(sel.position.y + 0.012);
  ring.scale.setScalar(sel.scale.x);
  ring.visible = mode !== 'one';

  const g = goal();
  const k = 1 - Math.exp(-dt * 4.5);
  view.target.lerp(g.target, k);
  view.dist += (g.dist - view.dist) * k;
  view.elev += (g.elev - view.elev) * k;
  camera.position.set(view.target.x, view.target.y + Math.sin(view.elev) * view.dist, view.target.z + Math.cos(view.elev) * view.dist);
  camera.lookAt(view.target);
  pawns.forEach((p) => p.medal.quaternion.copy(camera.quaternion));
  renderer.render(scene, camera);
});

if (location.hash.includes('debug')) {
  window.cups = {
    setMode,
    choose: (i) => { chosen = i; draw(); },
    freezeJump: (t) => pawns.forEach((p) => (p.jump = { t })),
    info: () => ({ mode, chosen, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
  };
}
