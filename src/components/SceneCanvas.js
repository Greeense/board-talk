// 3D 그림판 하나: 자리 크기에 맞춰 그리고, 화면을 떠날 때 정리한다.
// make(canvas)가 만든 장면은 setSize(가로, 세로, 해상도)와 dispose()가 있어야 한다.
import { html, useEffect, useRef } from '../lib.js';
import { pixelRatio, onStageResize } from '../stage.js';

export function SceneCanvas({ className, label, quality, make }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = make(canvas);
    const fit = () => scene.setSize(canvas.clientWidth, canvas.clientHeight, pixelRatio(quality));
    fit();
    const off = onStageResize(fit);
    return () => {
      off();
      scene.dispose();
    };
  }, []);

  return html`<canvas ref=${canvasRef} className=${className} aria-label=${label} aria-hidden=${label ? undefined : 'true'}></canvas>`;
}
