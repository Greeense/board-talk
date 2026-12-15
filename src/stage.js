// TV 16:9 화면 틀. 화면 전체를 1920×1080으로 그리고, 창 크기에 맞춰 통째로 늘리거나 줄인다 (남는 곳은 여백).
export const STAGE_W = 1920;
export const STAGE_H = 1080;

let scale = 1;
const listeners = new Set();

export const stageScale = () => scale;

// 3D 그림판 해상도: 화면에 실제로 보이는 크기에 맞춘다 (느린 기기는 quality=low로 낮춤)
export function pixelRatio(quality) {
  const max = quality === 'low' ? 1 : 2;
  return Math.max(0.5, Math.min(max, (window.devicePixelRatio || 1) * scale));
}

export function onStageResize(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function mountStage(el) {
  const fit = () => {
    scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    el.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    listeners.forEach((fn) => fn(scale));
  };
  window.addEventListener('resize', fit);
  fit();
}
