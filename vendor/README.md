# vendor

게임이 인터넷 없이 돌아가도록 외부 도구 파일을 그대로 넣어 둔 곳이다. 빌드나 설치 없이 `index.html`에서 바로 불러온다.
2026-12-15에 npm 공식 저장소(registry.npmjs.org)에서 받았고, 브라우저에서 쓰는 파일과 사용 허가(LICENSE)만 남겼다. 파일은 고치지 않는다.

| 폴더 | 도구 | 버전 | 넣은 파일 | 허가 |
| --- | --- | --- | --- | --- |
| `react/` | React | 18.3.1 | `react.production.min.js` (브라우저용 UMD, `window.React`) | MIT |
| `react-dom/` | ReactDOM | 18.3.1 | `react-dom.production.min.js` (브라우저용 UMD, `window.ReactDOM`) | MIT |
| `htm/` | htm | 3.1.1 | `htm.module.js` (JSX 대신 쓰는 도구) | Apache-2.0 |
| `three/` | Three.js | 0.187.0 | `three.module.js`, `three.core.js`, `addons/geometries/RoundedBoxGeometry.js` | MIT |

- React는 18.3.1을 쓴다. React 19부터는 빌드 없이 바로 불러오는 브라우저용 파일(UMD)이 없기 때문이다.
- `three`, `three/addons/`, `htm`이라는 이름은 `index.html`의 import map에서 이 폴더의 파일로 연결한다.
