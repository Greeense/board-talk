// 이름이 길면 자리에 맞게 글씨를 줄인다. 한글은 글씨 크기만큼, 영어·숫자는 그보다 좁게 자리를 쓴다고 어림한다.
// max: 가장 큰 글씨 (px), room: 쓸 수 있는 너비 (px)
export function fitSize(text, max, room) {
  const width = [...text].reduce((sum, ch) => sum + (ch === ' ' ? 0.32 : /[\x21-\x7e]/.test(ch) ? 0.64 : 1), 0);
  return { fontSize: Math.min(max, Math.floor(room / Math.max(1, width))) + 'px' };
}
