// 주사위 창 안의 3D 주사위.
// 숫자는 game.js가 정한다. 여기서는 그 숫자가 앞으로 오게 굴러가는 모습만 보여 준다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { diceFaceTexture } from './textures.js';

// 면 순서 +x, -x, +y, -y, +z, -z 에 붙일 숫자 (마주 보는 면의 합은 7)
const FACE_VALUES = [3, 4, 5, 2, 1, 6];
const NORMALS = [
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
];
const ROLL_TIME = 1.6;
const FRONT_TIME = 0.55; // 멈춘 뒤 나온 숫자 면을 정면으로 돌리는 시간 (초)
const FRONT_SCALE = 1.25; // 정면으로 돌면서 이만큼 커진다
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2); // 살짝 넘쳤다가 돌아옴

export class DiceView {
  constructor(canvas, { quality = 'high', value = 5 } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.camera.position.set(0, 0.6, 8);
    this.camera.lookAt(0, -0.2, 0);

    this.scene.add(new THREE.HemisphereLight('#FFFFFF', '#B8C0CF', 2.2));
    const sun = new THREE.DirectionalLight('#FFFFFF', 1.8);
    sun.position.set(-3, 8, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
    this.scene.add(sun);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.3 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.75;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floor = floor;

    // 비스듬히 기울여서 세 면이 보이게 (시안: rotateX(-20deg) rotateY(28deg))
    this.tilt = new THREE.Group();
    this.tilt.rotation.set(THREE.MathUtils.degToRad(22), THREE.MathUtils.degToRad(-28), 0);
    this.scene.add(this.tilt);
    this.tiltRest = this.tilt.quaternion.clone();
    // 정면: 나온 숫자 면이 카메라를 똑바로 보는 기울기
    const toCamera = -Math.atan2(this.camera.position.y, this.camera.position.z);
    this.tiltFront = new THREE.Quaternion().setFromEuler(new THREE.Euler(toCamera, 0, 0));
    this.front = null;
    this.materials = FACE_VALUES.map((n) => new THREE.MeshLambertMaterial({ map: diceFaceTexture(n, this.renderer) }));
    this.geometry = new RoundedBoxGeometry(2, 2, 2, 5, 0.32);
    this.cube = new THREE.Mesh(this.geometry, this.materials);
    this.cube.castShadow = true;
    this.tilt.add(this.cube);

    this.anim = null;
    this.cube.rotation.copy(this.restRotation(value));
    this.timer = new THREE.Timer();
    this.renderer.setAnimationLoop((time) => this.tick(time));
  }

  setSize(width, height, pixelRatio) {
    if (!width || !height) return;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  // 숫자 value가 있는 면이 앞(카메라 쪽)을 보는 회전
  restRotation(value) {
    const i = FACE_VALUES.indexOf(value);
    const q = new THREE.Quaternion().setFromUnitVectors(NORMALS[i], new THREE.Vector3(0, 0, 1));
    return new THREE.Euler().setFromQuaternion(q);
  }

  // 굴리기: 몇 바퀴 돌다가 value 면이 앞에 오면서 멈춘다. 다 멈추면 끝나는 Promise.
  roll(value) {
    const end = this.restRotation(value);
    const turns = () => Math.PI * 2 * (2 + Math.floor(Math.random() * 2)) + (Math.random() - 0.5) * 2;
    const spin = new THREE.Vector3(turns(), turns(), (Math.random() - 0.5) * Math.PI * 2);
    return new Promise((resolve) => {
      this.anim = { end, spin, t: 0, resolve };
    });
  }

  // 다 굴러간 뒤: 비스듬히 보이던 주사위를 돌려 나온 숫자 면을 화면 정면으로 크게 보여 준다. 다 돌면 끝나는 Promise.
  showFront() {
    return new Promise((resolve) => {
      this.front = { t: 0, resolve };
    });
  }

  tick(time) {
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.1);
    const now = this.timer.getElapsed();
    const f = this.front;
    if (f) {
      f.t = Math.min(1, f.t + dt / FRONT_TIME);
      this.tilt.quaternion.slerpQuaternions(this.tiltRest, this.tiltFront, easeOut(f.t));
      this.cube.scale.setScalar(1 + (FRONT_SCALE - 1) * easeOutBack(f.t));
      if (f.t >= 1) {
        this.front = null;
        f.resolve();
      }
    }
    const a = this.anim;
    if (a) {
      a.t = Math.min(1, a.t + dt / ROLL_TIME);
      const left = 1 - easeOut(a.t);
      this.cube.rotation.set(a.end.x + a.spin.x * left, a.end.y + a.spin.y * left, a.end.z + a.spin.z * left);
      // 통통 튀다가 멈춤
      this.cube.position.y = Math.abs(Math.sin(a.t * Math.PI * 3)) * 1.1 * (1 - a.t) * (1 - a.t);
      if (a.t >= 1) {
        this.cube.position.y = 0;
        this.anim = null;
        a.resolve();
      }
    } else {
      // 기다리는 동안 살짝 떠 있는 느낌
      this.cube.position.y = Math.sin(now * 2.2) * 0.06;
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.materials.forEach((m) => {
      m.map.dispose();
      m.dispose();
    });
    this.geometry.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // 창을 열고 닫을 때마다 그림판이 쌓이지 않게
  }
}
