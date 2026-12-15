// 3D 말: 원판을 쌓은 장기말 + 머리에 세운 두께 있는 동그란 메달.
// 모양은 시안 Main.dc.html 의 prof(z)를 그대로 옮겼다 (시안 1px = 0.0375).
// 메달은 장면이 매 프레임 카메라 쪽으로 돌린다 (사진이 찌그러지지 않게).
import * as THREE from 'three';
import { medalTexture } from './textures.js';

const PX = 0.0375;
const SC = 0.85;
// [아래 반지름, 위 반지름, 아래 높이, 위 높이, 'base'면 진한 색] (시안 px, sc 적용 전)
const PARTS = [
  [16, 16, 0, 4, 'base'],
  [16, 11, 4, 8, 'body'],
  [11, 8, 8, 28, 'body'],
  [10, 10, 28, 32, 'base'],
  [6.5, 6.5, 32, 35, 'body'],
];
export const MEDAL_RADIUS = 15 * PX;
export const MEDAL_HEIGHT = 46 * PX; // 메달 가운데 높이
export const PAWN_RADIUS = 16 * SC * PX;

export function createPawn(player, renderer) {
  const disposables = [];
  const keep = (x) => (disposables.push(x), x);
  const root = new THREE.Group(); // 칸 위 위치 (장면이 옮김)
  const hop = new THREE.Group(); // 점프 높이와 눌림
  root.add(hop);
  const mats = {
    body: keep(new THREE.MeshLambertMaterial({ color: player.color })),
    base: keep(new THREE.MeshLambertMaterial({ color: player.base })),
  };
  for (const [rb, rt, y0, y1, m] of PARTS) {
    const h = (y1 - y0) * SC * PX;
    const geo = keep(new THREE.CylinderGeometry(rt * SC * PX, rb * SC * PX, h, 32));
    const mesh = new THREE.Mesh(geo, mats[m]);
    mesh.position.y = y0 * SC * PX + h / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hop.add(mesh);
  }
  // 원판이 쌓인 느낌: 몸통에 얇은 띠
  const ringGeo = keep(new THREE.TorusGeometry(1, 0.06, 6, 32));
  ringGeo.rotateX(Math.PI / 2);
  for (const z of [12, 18, 24]) {
    const r = (11 - (z - 8) * 0.15) * SC * PX;
    const ring = new THREE.Mesh(ringGeo, mats.base);
    ring.scale.set(r, 1, r);
    ring.position.y = z * SC * PX;
    hop.add(ring);
  }

  // 메달: 가장자리(말의 진한 색) + 앞면 그림 + 뒷면
  const medal = new THREE.Group();
  medal.position.y = MEDAL_HEIGHT;
  const thick = 4 * PX;
  const rimGeo = keep(new THREE.CylinderGeometry(MEDAL_RADIUS, MEDAL_RADIUS, thick, 40));
  rimGeo.rotateX(Math.PI / 2); // 둥근 면이 앞(+z)을 보게
  const rim = new THREE.Mesh(rimGeo, mats.base);
  rim.castShadow = true;
  const faceGeo = keep(new THREE.CircleGeometry(MEDAL_RADIUS * 0.9, 40));
  const tex = keep(medalTexture(player, renderer));
  const face = new THREE.Mesh(faceGeo, keep(new THREE.MeshBasicMaterial({ map: tex })));
  face.position.z = thick / 2 + 0.003;
  const back = new THREE.Mesh(faceGeo, mats.base);
  back.position.z = -thick / 2 - 0.003;
  back.rotation.y = Math.PI;
  medal.add(rim, face, back);
  hop.add(medal);

  const dispose = () => disposables.forEach((d) => d.dispose());
  return { root, hop, medal, dispose };
}
