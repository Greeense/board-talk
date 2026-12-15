// 주사위 창: 화면 가운데 3D 주사위. 주사위를 누르면 굴러서 숫자를 알려 준다.
import { html, useEffect, useRef } from '../lib.js';
import { DiceView } from '../scene/dice.js';
import { pixelRatio, onStageResize } from '../stage.js';
import { Medal } from './TurnList.js';

const josa = (v) => (v === 2 || v === 4 || v === 5 ? '가' : '이');

export function DicePopup({ person, phase, value, onRoll, viewRef, quality }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const view = new DiceView(canvas, { quality });
    const fit = () => view.setSize(canvas.clientWidth, canvas.clientHeight, pixelRatio(quality));
    fit();
    const off = onStageResize(fit);
    viewRef.current = view;
    return () => {
      off();
      viewRef.current = null;
      view.dispose();
    };
  }, []);

  const hint =
    phase === 'rolling' ? '데굴데굴…' : phase === 'result' ? value + josa(value) + ' 나왔어요! ' + value + '칸 이동' : '주사위를 눌러서 굴려요';

  return html`
    <div className="overlay" role="dialog" aria-label="주사위 굴리기">
      <div className="dice-head">
        <${Medal} person=${person} size=${72} />
        <h2>${person.name}님 차례예요</h2>
      </div>
      <button type="button" className="dice-button" onClick=${onRoll} disabled=${phase !== 'ready'} aria-label="주사위 굴리기">
        <canvas ref=${canvasRef}></canvas>
      </button>
      <p className=${'dice-hint' + (phase === 'result' ? ' is-result' : '')}>${hint}</p>
    </div>
  `;
}
