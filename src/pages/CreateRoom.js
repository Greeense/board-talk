// 방 만들기: 제목, 비밀번호, 맵, 참가자(2~8명의 이름·사진·컵), 카드 설정(미션카드는 글을 고칠 수 있다). 시안은 design/CreateRoom.dc.html.
// 적던 것(draft)은 App이 들고 있어서, 홈에 갔다 와도 그대로 있다.
import { html, useEffect, useState } from '../lib.js';
import { drawTargets, refitTargets, MIN_PLAYERS, MAX_PLAYERS } from '../game/game.js';
import { defaultTitle } from '../game/storage.js';
import { closePictures } from '../scene/cupView.js';
import { MAPS } from '../data/maps.js';
import { startCup } from '../data/players.js';
import { PhotoPicker } from '../components/PhotoPicker.js';
import { CupPicker, CupPicture } from '../components/CupPicker.js';
import { CardSettings } from '../components/CardSettings.js';
import { BackButton, CameraIcon, PlusIcon } from '../components/icons.js';
import { KINDS, kindVars } from '../components/kinds.js';

const START_COUNT = 4;
const NAME_MAX = 6; // 멀리서도 읽히게 짧게
const TITLE_MAX = 14;

// 빈 방 만들기 종이. 참가자 칸은 늘 8개를 두고 앞에서부터 count개만 쓴다 (인원을 줄였다 늘려도 적은 이름이 남아 있게).
export const newDraft = (cards) => ({
  title: '',
  password: '',
  mapId: MAPS[0].id,
  count: START_COUNT,
  people: Array.from({ length: MAX_PLAYERS }, (_, i) => ({ name: '', photo: null, ...startCup(i) })),
  missions: drawTargets(cards.missions, START_COUNT),
  penalties: drawTargets(cards.penalties, START_COUNT),
});

// 맵마다 작은 그림
const MAP_ART = {
  field: html`<rect width="160" height="80" fill="#8DC27F" /><path d="M18 18H142V40H18V62H142" fill="none" stroke="#EBDDB6" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />`,
  mountain: html`<rect width="160" height="80" fill="#CFE2F5" /><path d="M10 80L66 18L96 50L114 34L154 80Z" fill="#7E9A86" /><path d="M66 18L54 31L66 36L78 31Z" fill="#FFFFFF" />`,
  fantasy: html`<rect width="160" height="80" fill="#EBD9AE" /><path d="M16 60C50 20 70 76 100 42S138 24 146 20" fill="none" stroke="#9A6B3C" strokeWidth="5" strokeDasharray="10 9" strokeLinecap="round" />`,
};

export function CreateRoom({ draft, setDraft, quality, onCreate, onBack }) {
  const [cupOf, setCupOf] = useState(null); // 컵을 고르는 중인 참가자 자리 (0~7)
  const [cards, setCards] = useState(null); // 보고 있는 카드 설정: null | 'mission' | 'penalty'
  const [problem, setProblem] = useState('');
  useEffect(() => closePictures, []);

  const { count, people } = draft;
  const change = (part) => setDraft((d) => ({ ...d, ...part }));
  const changePerson = (i, part) => {
    setProblem('');
    setDraft((d) => ({ ...d, people: d.people.map((p, k) => (k === i ? { ...p, ...part } : p)) }));
  };
  const setCount = (n) =>
    setDraft((d) => ({
      ...d,
      count: n,
      missions: refitTargets(d.missions, d.count, n),
      penalties: refitTargets(d.penalties, d.count, n),
    }));
  const editMission = (id, custom) => setDraft((d) => ({ ...d, missions: d.missions.map((c) => (c.id === id ? { ...c, custom } : c)) }));
  // 색은 서로 겹치지 않게: 다른 자리가 쓰던 색을 고르면 둘이 바꾼다
  const setColor = (i, { color, base }) =>
    setDraft((d) => {
      const mine = { color: d.people[i].color, base: d.people[i].base };
      return { ...d, people: d.people.map((p, k) => (k === i ? { ...p, color, base } : p.color === color ? { ...p, ...mine } : p)) };
    });
  const owners = Object.fromEntries(people.slice(0, count).map((p, i) => [p.color, i + 1]));

  return html`
    <div className="create">
      <section className="create-side">
        <header className="page-head">
          <${BackButton} onClick=${onBack} />
          <h1>방 만들기</h1>
        </header>

        <label className="field-box">
          <b>방 제목</b>
          <input className="field" type="text" maxLength=${TITLE_MAX} placeholder=${defaultTitle()} value=${draft.title} onChange=${(e) => change({ title: e.target.value })} />
        </label>

        <label className="field-box">
          <b>비밀번호 <small>이 방을 다시 열 때 필요해요</small></b>
          <input className="field" type="password" autoComplete="off" placeholder="비우면 잠그지 않아요" value=${draft.password} onChange=${(e) => change({ password: e.target.value })} />
        </label>

        <div className="field-box" role="group" aria-label="맵">
          <b>맵</b>
          <div className="map-tiles">
            ${MAPS.map(
              (m) => html`
                <button
                  key=${m.id}
                  type="button"
                  className=${'map-tile' + (m.id === draft.mapId ? ' is-on' : '')}
                  disabled=${!m.file}
                  aria-pressed=${m.id === draft.mapId}
                  onClick=${() => change({ mapId: m.id })}
                >
                  <svg viewBox="0 0 160 80" aria-hidden="true">${MAP_ART[m.id]}</svg>
                  <span>${m.name}</span>
                  ${!m.file && html`<small>곧 나와요</small>`}
                </button>
              `,
            )}
          </div>
        </div>

        <div className="card-buttons">
          ${['mission', 'penalty'].map(
            (kind) => html`
              <button key=${kind} type="button" className="btn btn-white" style=${kindVars(kind)} onClick=${() => setCards(kind)}>
                <i className="card-mark" aria-hidden="true"></i>${KINDS[kind].name}카드 설정
              </button>
            `,
          )}
        </div>
      </section>

      <section className="create-main">
        <header className="people-head">
          <h2>참가자</h2>
          <p className=${problem ? 'is-problem' : ''} role=${problem ? 'alert' : undefined}>
            ${problem || '동그라미는 사진, 컵은 말 고르기예요. 이름을 비우면 번호로 불러요.'}
          </p>
          <div className="stepper" role="group" aria-label="참가 인원">
            <button type="button" aria-label="인원 줄이기" disabled=${count <= MIN_PLAYERS} onClick=${() => setCount(count - 1)}>−</button>
            <b aria-live="polite">${count}명</b>
            <button type="button" aria-label="인원 늘리기" disabled=${count >= MAX_PLAYERS} onClick=${() => setCount(count + 1)}>+</button>
          </div>
        </header>

        <ol className="people">
          ${people.map((p, i) => {
            const num = i + 1;
            if (num > count) {
              return html`
                <li key=${num}>
                  <button type="button" className="person-add" onClick=${() => setCount(num)}><${PlusIcon} size=${44} />${num}번</button>
                </li>
              `;
            }
            const ring = { borderColor: p.photo ? p.color : undefined, backgroundImage: p.photo ? 'url(' + p.photo + ')' : undefined };
            return html`
              <li key=${num} className="person">
                <span className="person-num" style=${{ background: p.color }}>${num}</span>
                <${PhotoPicker}
                  className=${'person-photo' + (p.photo ? ' has-photo' : '')}
                  label=${num + '번 ' + (p.photo ? '사진 바꾸기' : '사진 넣기')}
                  style=${ring}
                  onPhoto=${(photo) => changePerson(i, { photo })}
                  onError=${setProblem}
                >
                  ${!p.photo && html`<${CameraIcon} size=${46} />`}
                <//>
                <input
                  className="field person-name"
                  type="text"
                  maxLength=${NAME_MAX}
                  aria-label=${num + '번 이름'}
                  placeholder=${num + '번 이름'}
                  value=${p.name}
                  onChange=${(e) => changePerson(i, { name: e.target.value })}
                />
                <button type="button" className="person-cup" aria-label=${num + '번 컵 고르기'} onClick=${() => setCupOf(i)}>
                  <${CupPicture} color=${p.color} base=${p.base} drink=${p.drink} />
                </button>
              </li>
            `;
          })}
        </ol>

        <button type="button" className="btn btn-red create-btn" onClick=${onCreate}>방 만들기</button>
      </section>

      ${cupOf !== null &&
      html`<${CupPicker}
        person=${{ ...people[cupOf], num: cupOf + 1 }}
        owners=${owners}
        quality=${quality}
        onChange=${(part) => changePerson(cupOf, part)}
        onColor=${(c) => setColor(cupOf, c)}
        onError=${(text) => {
          setCupOf(null);
          setProblem(text);
        }}
        onClose=${() => setCupOf(null)}
      />`}
      ${cards &&
      html`<${CardSettings}
        kind=${cards}
        cards=${cards === 'mission' ? draft.missions : draft.penalties}
        people=${people.slice(0, count).map((p, i) => ({ num: i + 1, name: p.name.trim() }))}
        onEdit=${cards === 'mission' ? editMission : undefined}
        onClose=${() => setCards(null)}
      />`}
    </div>
  `;
}
