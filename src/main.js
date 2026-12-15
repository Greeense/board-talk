// 화면 시작점. 보드 칸과 맵 정보를 불러와서 게임 화면을 띄운다.
// 주소 뒤에 붙일 수 있는 것 (확인용):
//   ?players=2 ~ 8   참가자 수 (기본 4명, 1단계 시험용 이름)
//   ?mission=5 ~ 60  미션 시간(초). 기본 60초, 빨리 해 볼 때만 줄인다
//   ?quality=low     느린 기기용 (그림자 끄고 해상도 낮춤)
//   #debug           window.boardTalk 로 상태를 볼 수 있음
import { html, ReactDOM, useState, useMemo } from './lib.js';
import { mountStage } from './stage.js';
import { Game } from './pages/Game.js';
import { samplePlayers } from './data/players.js';

const params = new URLSearchParams(location.search);
const quality = params.get('quality') === 'low' ? 'low' : 'high';
const playerCount = Number(params.get('players')) || 4;
const missionSeconds = Math.min(60, Math.max(5, Number(params.get('mission')) || 60));
const debug = location.hash.includes('debug');

async function loadJSON(path) {
  const res = await fetch(new URL(path, import.meta.url));
  if (!res.ok) throw new Error(path + ' (' + res.status + ')');
  return res.json();
}

function hasWebGL() {
  const c = document.createElement('canvas');
  return !!(c.getContext('webgl2') || c.getContext('webgl'));
}

function App({ board, map, missions, penalties }) {
  const [round, setRound] = useState(1);
  const people = useMemo(() => samplePlayers(playerCount), []);
  return html`<${Game}
    key=${round}
    map=${map}
    cells=${board.cells}
    people=${people}
    missions=${missions.cards}
    penalties=${penalties.cards}
    missionSeconds=${missionSeconds}
    quality=${quality}
    debug=${debug}
    onRestart=${() => setRound((r) => r + 1)}
  />`;
}

function showError(stage, text) {
  stage.innerHTML = '';
  const p = document.createElement('p');
  p.className = 'load-error';
  p.textContent = text;
  stage.appendChild(p);
}

const stage = document.getElementById('stage');
mountStage(stage);
if (!hasWebGL()) {
  showError(stage, '이 브라우저는 3D 그림(WebGL)을 그릴 수 없어요. 최신 크롬·엣지·사파리로 열어 주세요.');
} else {
  Promise.all(['board.json', 'maps/field.json', 'missions.json', 'penalties.json'].map((f) => loadJSON('./data/' + f)))
    .then(([board, map, missions, penalties]) =>
      ReactDOM.createRoot(stage).render(html`<${App} board=${board} map=${map} missions=${missions} penalties=${penalties} />`),
    )
    .catch((e) => showError(stage, '게임 파일을 불러오지 못했어요: ' + e.message));
}
