/*
파일명: film-layout.ts
경로: src/scripts/animations/film-layout.ts
목적: 영상과 웹 레이어가 같은 초 단위 좌표와 자세를 공유하도록 함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/

const { sin, cos, PI } = Math;
const round = (n: number) => Math.round(n * 1000) / 1000;
const rad = PI / 180;
const rotate = (angle: number, x: number, y: number) => `rotate(${round(angle)} ${x} ${y})`;
const move = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;
const scale = (x: number, y = x) => `scale(${round(x)} ${round(y)})`;
export function ramp(t: number, width: number) {
  const p = Math.max(0, Math.min(t / width, 1));
  return p * p * p * (10 + p * (6 * p - 15));
}

export function hold(t: number, from: number, to: number, width = .57) {
  return ramp(t - from, width) - ramp(t - to, width);
}

// 한 편의 첫 프레임과 마지막 자세를 같은 위상에 두어 표지와 이어지게 함
export const filmSeconds=33;
// 320×270 원화의 배율과 걸음 폭을 발화 레이어와 프레임 렌더러가 공유함
export const portraitScale = 2.15;
export const walkDistance = 72;
export const portraitTop = -16;
export const framesPerFilm=filmSeconds*30;
export function cycle(t:number, frequency:number, phase=0) {
  const cycles=Math.round(frequency*filmSeconds/(2*PI));
  return sin(2*PI*cycles*t/filmSeconds+phase);
}

// 초 단위로 시선이 머무는 구간과 수평 방향을 지정함
const looks = [
  [[4.34, 6.63, .9], [8.29, 10.03, -.38], [12.12, 14.08, .68], [17.6, 20.16, .86], [23.5, 24.47, .5], [26.56, 28.36, .51]],
  [[2.25, 3.88, -.54], [5.1, 7.7, -.92], [10.57, 12.12, -.39], [14.61, 17.92, -.89], [18.85,21.15,-.8], [22.19, 24.14, -.72], [26.6, 27.92, -.52]],
  [[3.78, 5.92, .8], [8.87, 10.29, .44], [13.11, 15.02, -.42], [18.51, 21.47, .98], [23.81, 25.48, .54]],
];

export function owlPose(chapter:number,t:number) {
  const clock = t + chapter * .43;
  const look = (lead: number) => looks[chapter].reduce((sum, [a,b,k]) =>
    sum + k * hold(t + lead, a, b, lead ? .24 : .64), 0);
  const study = chapter === 1 ? hold(t,9.32,11.48) + hold(t,24.55,26.1) : 0;
  const reading = chapter === 2 ? 1 - hold(t,2.67,31.63,.96) + hold(t,7.36,10.52,.69)
    + hold(t,12.52,14.91,.68) + hold(t,16,19.05,.77) + hold(t,23.42,25.45,.73) : 0;
  const offer = chapter === 2 ? hold(t,25.6,30.48,2.32) : 0;
  const scan = -.45*cycle(t,2.12);
  const typing = chapter === 0 ? hold(t,8.19,10.25) + hold(t,14.52,16.4) + hold(t,18.17,19.31) : 0;
  const focus = study + reading + typing;
  // 자료를 보거나 입력할 때는 상대를 향하던 시선을 손 앞의 물체로 옮김
  const turn = look(0) * (1-focus) + study*.42 + reading*scan*.56 - typing*.25;
  const gaze = look(.16) * (1-focus) + study*.6 + reading*scan - typing*.34;
  const blink = [1.84, 5.08, 8.71, 12.79, 16.54, 19.93, 24.76, 28.33, 31.61].reduce(
    (sum, start) => sum + hold(clock, start, start + .116, .102), 0);
  const nod = hold(t, 1.08, 1.37, .34) + hold(t, 26.75, 27.06, .37) + hold(t,30.36,30.7,.47);
  const yaw = turn * .415;
  const tilt = (1.25 * cycle(clock,1.42) + turn * 3.1 - 4.3 * hold(t, 2.4, 3.86)
    + 4.6 * study - 2.6 * reading + 4.1 * offer) * rad;
  const rise = 4.2 * focus + 2.8 * nod + .56 * cycle(clock,2.4) - 4 * offer;
  const project = (x: number, y: number, depth: number) => {
    const dx = x - 169, dy = y - 115;
    const u = dx * cos(yaw) + depth * sin(yaw);
    const pitch = .094 * reading;
    const v = cos(pitch)*dy + sin(pitch)*depth;
    return [169 + cos(tilt) * u - sin(tilt) * v, 115 + rise + sin(tilt) * u + cos(tilt) * v];
  };
  // 렌더링된 윗부리와 언어별 발화 레이어에 같은 돌출 깊이를 적용함
  const [bx, by] = project(169, 121 + 8 * sin(yaw) ** 2, 50);
  const bill = move(bx, by) + rotate(tilt/rad,0,0) + scale(cos(yaw),1) + move(-169,-121);
  const advance = chapter === 1 ? hold(t,5.03,8.36,.84)+hold(t,14.4,22.2,1) : 0;
  const step = sin(2*PI*advance);
  const x = chapter===1 ? 566-walkDistance*advance : 26, y = portraitTop-8*step*step;
  return {clock,study,reading,offer,gaze,focus,blink,yaw,tilt,project,bill,advance,step,x,y};
}

export function filmLayout(chapter:number,t:number) {
  const center = chapter === 1 ? 326 : 954;
  const transition = hold(t,4.97,25.44,1.06);
  const titleOpacity = 1-ramp(transition,.56);
  const illustration = ramp(transition-.35,.65);
  const closing = t >= 24;
  const next = ramp(t-11,1.5);
  const done = ramp(t-19,1.6);
  return { center, illustration, titleOpacity, closing, next, done };
}
