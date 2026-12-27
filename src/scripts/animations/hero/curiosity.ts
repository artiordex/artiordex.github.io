/*
파일명: curiosity.ts
경로: src/scripts/animations/hero/curiosity.ts
목적: 시선 이동과 오브젝트 모션을 동기화함
작성자: AI전략팀
작성일: 2026-12-26
수정일: 2026-12-27
*/
import { observeHero } from "./visibility";
import { createJourney, ease } from "./journey";

const chapters = [
  [0, "연필"],
  [2.6, "돋보기"],
  [4.6, "카메라"],
  [7, "나침반"],
  [9.8, "지구본"],
  [12.6, "산맥"],
  [18, "책"],
  [20, "민시우"],
] as const;

export function setupCuriosity(hero: HTMLElement) {
  const get = (selector: string) => hero.querySelector<HTMLElement>(selector)!;
  const canvas = get("#journey") as HTMLCanvasElement;
  const draw = createJourney(canvas);
  const atlas = get("#atlas");
  const copy = get(".hero-copy");
  const intro = get(".intro");
  const byline = get(".byline");
  const explore = get(".explore");
  const writing = get("#writing");
  const thread = get("#thread");
  get("#atlas-needle").setAttribute("transform", "rotate(43 245 435)");
  const chapter = get("#chapter");
  const track = get(".track") as HTMLInputElement;
  const duration = Number(track.max);
  let time = 0,
    last = 0,
    frame = 0,
    enabled = false,
    visible = false,
    seeking = false;
  let width = 0,
    height = 0,
    bookX = 0,
    bookY = 0,
    bookWidth = 0,
    titleY = 0;

  function render() {
    if (!width || !height) return;
    const t = time;
    const mobile = width <= 760;
    const away = ease(2.8, 5, t) - ease(18.6, 20.5, t);
    const focus = copy.matches(":focus-within") ? 0 : away;
    const shrink = 1 - (mobile ? 0.35 : 0.65) * focus;
    copy.style.transform = `translateY(${(26 - titleY) * focus}px) scale(${shrink})`;
    for (const el of [intro, byline, explore]) el.style.opacity = String(Math.max(0, 1 - focus * 2));
    explore.style.pointerEvents = focus > 0.5 ? "none" : "";
    const index = chapters.reduce((i, [start], j) => (t >= start ? j : i), 0);
    const caption = `0${index + 1} / 08　${chapters[index][1]}`;
    if (chapter.textContent !== caption) chapter.textContent = caption;
    track.value = String(t);
    track.style.setProperty("--played", `${(t / duration) * 100}%`);
    track.setAttribute("aria-valuetext", `${chapters[index][1]} · ${t.toFixed(1)}초`);

    // 왼쪽 삽화 중앙을 화면 좌표로 고정해 풍경과 책상이 같은 궤적으로 물러남
    const pull = ease(17.5, 20.5, t);
    const zoom = Math.pow(10, 1 - pull);
    const x = width / 2 + (bookX - width / 2) * pull;
    const y = height / 2 + (bookY - height / 2) * pull;
    atlas.style.visibility = t < 17.5 ? "hidden" : "visible";
    atlas.style.transform = `translate(${x - bookX}px,${y - bookY}px) scale(${zoom})`;
    writing.setAttribute("transform", `rotate(${Math.sin(t * 6) * 2.5} 478 516)`);
    thread.style.strokeDashoffset = String(1 - ease(20, 22, t));
    canvas.style.opacity = String(1 - ease(19.35, 19.95, t) + ease(22.8, 24, t));
    if (t < 19.95 || t > 22.8) draw(t > 22.8 ? 0 : t, width, height, away, x, y, bookWidth * zoom);
  }

  function tick(now: number) {
    if (last) time = (time + (now - last) / 1000) % duration;
    last = now;
    render();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (enabled && visible && !seeking && !document.hidden) frame = requestAnimationFrame(tick);
  }
  observeHero(hero, active => {
    visible = active;
    sync();
  });
  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(2, devicePixelRatio, Math.sqrt(2800000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    bookWidth = atlas.clientWidth;
    bookX = width * (width <= 760 ? 0.5 : 0.7) - 0.08125 * bookWidth;
    bookY = (width <= 760 ? 0.65 : 0.46) * height + 0.24 * atlas.clientHeight;
    titleY = copy.offsetTop;
    render();
  }).observe(hero);
  copy.addEventListener("focusin", () => requestAnimationFrame(render));
  copy.addEventListener("focusout", () => requestAnimationFrame(render));
  track.oninput = () => {
    time = track.valueAsNumber;
    render();
  };
  track.onpointerdown = (event) => {
    track.setPointerCapture(event.pointerId);
    seeking = true;
    sync();
  };
  track.onlostpointercapture = () => {
    seeking = false;
    sync();
  };
  get(".replay").onclick = () => {
    time = 0;
    render();
    if (!enabled) get(".motion-toggle").click();
    sync();
  };
  return (play: boolean) => {
    if (!play && !enabled && !time) time = 21.5;
    enabled = play;
    render();
    sync();
  };
}
