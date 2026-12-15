// 1단계 시험용 참가자. 4단계(방 만들기)에서 입력한 이름·사진으로 바뀐다.
// 앞의 4명 색은 시안 Main.dc.html 의 players()와 같다. color: 말 몸통, base: 진한 색(받침·메달 가장자리)
export const SAMPLE_PLAYERS = [
  { name: '지민', color: '#C62F35', base: '#8E1F24' },
  { name: '현우', color: '#2F62D6', base: '#1E4296' },
  { name: '서연', color: '#1F7A45', base: '#13512D' },
  { name: '도윤', color: '#8A5A00', base: '#5C3C00' },
  { name: '하은', color: '#7B4BC4', base: '#52308A' },
  { name: '민준', color: '#138A8A', base: '#0B5E5E' },
  { name: '지우', color: '#C2407E', base: '#86274F' },
  { name: '서준', color: '#4A5875', base: '#2E374A' },
];

// 참가자 n명 (2~8). 이름 첫 글자는 사진이 없을 때 메달에 들어간다.
export function samplePlayers(n) {
  const count = Math.max(2, Math.min(8, n || 4));
  return SAMPLE_PLAYERS.slice(0, count).map((p, i) => ({
    id: 'p' + (i + 1),
    num: i + 1,
    ...p,
    initial: p.name.slice(0, 1),
    photo: null,
  }));
}
