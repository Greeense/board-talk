// 카드와 효과 팝업의 이름·색 (시안 design/Main.dc.html 의 kinds, chips 그대로)
export const KINDS = {
  mission: { name: '미션', color: '#3B6FE0', side: '#2A55B8', chipBg: '#DCE8FF', chipFg: '#1D3F99' },
  penalty: { name: '벌칙', color: '#E0662E', side: '#B84E1C', chipBg: '#FFE3D6', chipFg: '#9A3A10' },
  forward: { name: '보상', chipBg: '#DDF3E4', chipFg: '#17663A' },
  resting: { name: '쉬는 차례', chipBg: '#EEE3FA', chipFg: '#5B2E9E' },
};

// 카드 앞면 아래에 들어가는 그림. 미션카드끼리, 벌칙카드끼리 같은 그림을 쓴다.
// 바꿀 때는 src/images/의 두 파일을 같은 이름으로 덮어쓰면 된다 (PNG, 1200×600).
export const CARD_IMAGES = {
  mission: new URL('../images/card-mission.png', import.meta.url).href,
  penalty: new URL('../images/card-penalty.png', import.meta.url).href,
};

// 카드 색을 CSS(--kind, --kind-side)로 넘기기
export const kindVars = (kind) => ({ '--kind': KINDS[kind].color, '--kind-side': KINDS[kind].side });
export const chipStyle = (kind) => ({ background: KINDS[kind].chipBg, color: KINDS[kind].chipFg });

// 지명 표시: "2번 참가자(현우)에게". 이름이 없으면 "2번 참가자에게"
export const whoText = (person) => person.num + '번 참가자' + (person.name && person.name !== person.num + '번' ? '(' + person.name + ')' : '') + '에게';
