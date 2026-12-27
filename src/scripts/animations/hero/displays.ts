/*
파일명: displays.ts
경로: src/scripts/animations/hero/displays.ts
목적: 책장의 진행에 맞춰 맥북 웹 시안, 발표 슬라이드와 피벗 모니터의 코드를 순차 갱신함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { createEditor } from "./editor";
import { at, deskStart, glide, mix, query, show, span, stills, transform } from "./motion";

// 버튼 순서와 무관하게 책 → 왼쪽 → 중앙 → 오른쪽으로 이동함
export const deskRoles = [2, 0, 1, 3];
export const beats = [0, 1800, 3800, 5800, 7800];
export const deskPhase = (time: number) =>
  time < beats[1] ? 0 : time < beats[2] ? 1 : time < beats[3] ? 2 : 3;
export const deskStill = (role: number) => [940, 2990, 4870, stills[1] - deskStart][deskRoles.indexOf(role)];

// 모서리와 포인터가 같은 좌표를 사용해야 드래그 도중 분리되지 않음
export function headingCorner(time: number) {
  const scale = mix(0.59, 1, glide(time, 2190, 2930));
  return { x: 85 + 119 * scale, y: 373 + 52 * scale, scale };
}
function createTyping(hero: HTMLElement) {
  const get = query(hero);
  const keys = get("#key-presses");
  const keycaps = [...keys.querySelectorAll("path")];
  const edit = createEditor(hero);
  const cursor = get("#editor-caret");
  const line = get("#editor-line");
  return (time: number) => {
    const t = time - beats[3];
    edit(t);
    const active = glide(t, 0, 110) * (1 - glide(t, 1750, 1970));
    show(cursor, active);
    show(line, active);
    show(keys, active);
    if (active === 0) return;
    const strike = Math.floor(t / 105);
    keycaps.forEach((key, i) => {
      const push = i === strike % keycaps.length && t < 1365 ? Math.sin((Math.PI * (t % 105)) / 105) : 0;
      show(key, push * 0.95);
      transform(key, at(0, 3 * push));
    });
  };
}

export function createDisplays(hero: HTMLElement) {
  const get = query(hero);
  const heading = get("#web-scale"),
    outline = get("#web-selection");
  const summary = get("#slide-final");
  const slide = get("#slide-overview"),
    content = get("#slide-content");
  const cover = get("#chart-cover"),
    pulse = get("#chart-pulse");
  const editor = createTyping(hero);
  return (time: number) => {
    const { scale } = headingCorner(time);
    transform(heading, at(85, 373, scale) + " translate(-85 -373)");
    show(outline, glide(time, 1830, 2070) * (1 - glide(time, 3100, 3460)));
    const change = glide(time, 4050, 4400);
    show(slide, 1 - change);
    show(summary, change);
    transform(content, at(0, -36 * change));
    const draw = glide(time, 4340, 5360);
    cover.setAttribute("x", String(mix(563, 989, draw)));
    const hit = span(time, 5250, 5730);
    pulse.setAttribute("r", String(9 + hit * 27));
    show(pulse, glide(hit, 0, 0.16) * (1 - hit));
    editor(time);
  };
}
