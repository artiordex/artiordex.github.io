/*
파일명: motion.ts
경로: src/scripts/animations/hero/motion.ts
목적: 히어로의 단일 시간축과 SVG 좌표 변환을 정의함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
// 재생 시각과 원본 장면 좌표를 연결함. 질문과 보고서는 중간 조작보다 오래 보여 줌
const cues = [
  [0, 0], [4900, 4900], [6900, 7900], [23000, 24000],
  [27500, 29000], [34400, 37900], [37000, 41000], [40000, 44000],
] as const;

function convertTime(value: number, from: 0 | 1) {
  const to = 1 - from;
  for (let i = 1; i < cues.length; i++) {
    const a = cues[i - 1], b = cues[i];
    if (value <= b[from]) {
      return a[to] + (value - a[from]) * (b[to] - a[to]) / (b[from] - a[from]);
    }
  }
  return cues[cues.length - 1][to];
}
export const playbackTime = (frame: number) => convertTime(frame, 1);
export const frameTime = (elapsed: number) => convertTime(elapsed, 0);
export const deskStart = 9550;
export const diveStart = 17400;
export const studioDelay = 6000;
// 각 시점은 원본 장면 좌표의 밀리초이며 직접 접근과 동작 줄이기에서도 같은 장면을 사용함
export const studyMarks = [24000, 29000, 32000, 35400, 37900];
export const studyStills = [28100, 31100, 34400, 37100, 40100];
export const signatureAt = 41000;
// 벽에 한 번 부딪힌 뒤 바닥에서 반발할 때마다 체공 시간이 줄어듦
export const floorHits = [1320, 2000, 2420, 2670, 2820];
export const ballRest = 2920;
export const signatureDelay = signatureAt - 27700;
export const marks = [0, 8340, 18600, studyMarks[0], signatureAt, 44000];
export const stills = [5900, deskStart + 6600, 23700, studyStills[0], marks[5]];
export const studyIndex = (time: number) => Math.max(0, studyMarks.filter(mark => time >= mark).length - 1);
export const signatureLayout = (mobile: boolean) =>
  mobile ? { x: 2, y: 339, size: .664 } : { x: 4, y: 93, size: 1 };
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const span = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export function glide(t: number, a: number, b: number) {
  const u = span(t, a, b);
  return u * u * u * (10 + u * (6 * u - 15));
}
export function settle(t: number, a: number, b: number, back = 0) {
  const v = span(t, a, b) - 1;
  return 1 + v * v * ((back + 1) * v + back);
}
export const arc = (p: number) => 4 * p * (1 - p);
export const transform = (el: SVGElement, value: string) => el.setAttribute("transform", value);
export const show = (el: SVGElement | HTMLElement, value: number) => {
  el.style.opacity = String(Math.max(0, Math.min(1, value)));
};
export const at = (x: number, y: number, scale = 1, angle = 0) =>
  `translate(${x} ${y}) rotate(${angle}) scale(${scale})`;
export function query(hero: HTMLElement) {
  return <T extends Element = SVGElement>(selector: string) => hero.querySelector<T>(selector)!;
}

export type Frame = { t: number; mobile: boolean; dx: number; dy: number; role: number };
export type Pointer = {
  x: number;
  y: number;
  size?: number;
  angle?: number;
  opacity?: number;
  press?: number;
};
