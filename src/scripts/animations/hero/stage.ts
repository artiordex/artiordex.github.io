/*
파일명: stage.ts
경로: src/scripts/animations/hero/stage.ts
목적: 직무 제목과 프로젝트 카드를 같은 시계로 재생하고 포인터와 키보드 입력을 처리함
작성자: AI전략팀
작성일: 2026-12-23
수정일: 2026-12-27
*/
import { observeHero } from "./visibility";

import { setupInside } from "./inside";
import { setupCuriosity } from "./curiosity";
import { setupFilm } from "./film";

const duration = 5600;
const transition = 1050;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(value, limit));

export function setupStage(hold: () => void) {
  const hero = document.querySelector<HTMLElement>(".hero")!;
  if (hero.querySelector("#identity")) return setupInside(hero, hold);
  if (hero.querySelector("#atlas")) return setupCuriosity(hero);
  const film = hero.querySelector<HTMLCanvasElement>("#film");
  if (film) return setupFilm(hero, film);
  const studio = hero.querySelector<HTMLElement>(".studio")!;
  const cards = [...studio.querySelectorAll<HTMLAnchorElement>(".sample")];
  const title = hero.querySelector("h1")!;
  const roles = [...title.querySelectorAll<HTMLAnchorElement>("[data-field]")];
  const descriptions = [...hero.querySelectorAll<HTMLElement>("[data-intro]")];
  const scenes = [...hero.querySelectorAll<HTMLButtonElement>("[data-scene]")];
  const list = hero.querySelector<HTMLElement>(".scene-list")!;
  const header = document.querySelector<HTMLElement>(".site-header")!;
  const canHover = matchMedia("(hover: hover)");

  title.querySelectorAll<HTMLElement>(".role-line").forEach(line => {
    const glyphs = Array.from(line.textContent ?? "", (char, i) => {
      const glyph = document.createElement("span");
      glyph.textContent = char;
      glyph.style.setProperty("--i", String(i));
      return glyph;
    });
    line.replaceChildren(...glyphs);
  });

  let current = 0, previous = 0;
  let elapsed = 0;
  let frame = 0, lastFrame = 0, release = 0;
  let visible = false, playing = false, started = false;
  let lookX = 0, lookY = 0;
  let drag: { id: number; x: number; y: number } | undefined;
  hero.querySelector<HTMLElement>(".reel")!.hidden = false;

  function settle() {
    window.clearTimeout(release);
    roles.forEach((role, index) => {
      role.hidden = index !== current;
      role.inert = false;
      role.classList.remove("leaving", "arriving");
    });
    descriptions[current].classList.remove("arriving");
  }

  function choose(index: number) {
    elapsed = 0;
    if (current === index) return;
    settle();
    previous = current;
    current = index;
    cards.forEach((card, i) => {
      card.dataset.position = String((i - current + cards.length) % cards.length);
      card.inert = current !== i;
    });
    hero.dataset.role = scenes[current].dataset.scene;
    scenes.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === current));
      descriptions[i].hidden = i !== current;
    });
    roles[current].hidden = false;
    if (playing) {
      roles[previous].inert = true;
      roles[previous].classList.add("leaving");
      roles[current].classList.add("arriving");
      descriptions[current].classList.add("arriving");
      release = window.setTimeout(settle, transition);
    } else {
      settle();
    }

    requestFrame();
  }

  function relative(step: number) {
    choose((current + step + scenes.length) % scenes.length);
  }
  scenes.forEach((button, i) => button.addEventListener("click", () => choose(i)));
  hero.querySelector(".prev")!.addEventListener("click", () => relative(-1));
  hero.querySelector(".next")!.addEventListener("click", () => relative(1));
  list.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    relative(event.key === "ArrowRight" ? 1 : -1);
    scenes[current].focus({ preventScroll: true });
  });

  // 수평 스와이프와 탭을 구분하고 세로 스크롤은 브라우저에 맡김
  let swiped = false;
  let tapped = false;
  studio.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    swiped = tapped = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
  });
  studio.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    swiped = Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(event.clientY - drag.y);
    tapped = event.pointerType === "touch" && Math.hypot(dx, event.clientY - drag.y) < 12;
    if (swiped) relative(dx < 0 ? 1 : -1);
    drag = undefined;
  });
  studio.addEventListener("pointercancel", () => { drag = undefined; tapped = false; });
  // 스와이프 직후 카드의 활성 상태가 바뀌어도 한 번의 탭으로 열리게 함
  studio.addEventListener("touchend", event => {
    if (!tapped || event.touches.length || !event.cancelable) return;
    tapped = false;
    if (!(event.target instanceof Element) || !event.target.closest(".sample")) return;
    event.preventDefault();
    cards[current].click();
  }, { passive: false });
  studio.addEventListener("click", event => {
    if (swiped && event.detail) event.preventDefault();
    swiped = false;
  });
  hero.addEventListener("pointermove", event => {
    if (playing && event.pointerType === "mouse") {
      const rect = hero.getBoundingClientRect();
      lookX = event.clientX / rect.width - .5;
      lookY = (event.clientY - rect.top) / rect.height - .5;
    }
  });
  hero.addEventListener("pointerleave", () => { lookX = lookY = 0; });

  let x = 0, y = 0;
  function paint(now: number) {
    frame = 0;
    const dt = playing && lastFrame ? Math.min(now - lastFrame, 160) : 0;
    lastFrame = now;
    const reading = studio.matches(":focus-within") || document.querySelector("dialog[open]") ||
      (canHover.matches && studio.matches(":hover")) || title.matches(":focus-within") || (canHover.matches && title.matches(":hover")) ||
      scenes[current].matches(":focus-visible");
    if (!drag) {
      if (!reading) elapsed += dt;
      if (elapsed >= duration) relative(1);
    }
    const easing = 1 - Math.exp(-dt / 125);
    x += (lookX - x) * easing;
    y += (lookY - y) * easing;
    studio.style.setProperty("--turn", (x * 10).toFixed(2) + "deg");
    studio.style.setProperty("--tilt", (-y * 12).toFixed(2) + "deg");
    list.style.setProperty("--playhead", playing ? String(elapsed / duration) : "1");
    if (playing) requestFrame();
  }

  function requestFrame() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function syncVisibility() {
    cancelAnimationFrame(frame);
    lastFrame = frame = 0;
    hero.classList.toggle("in-view", visible && !document.hidden);
    requestFrame();
  }
  observeHero(hero, active => {
    visible = active;
    syncVisibility();
  });

  function onScroll() {
    if (!playing) return;
    const distance = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    header.style.setProperty("--scroll", String(clamp(scrollY / distance, 1)));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  const resize = new ResizeObserver(onScroll);
  resize.observe(document.body);

  return (enabled: boolean) => {
    playing = enabled;
    if (!enabled) {
      settle();
    } else if (!started && !scrollY && !location.hash) {
      roles[0].classList.add("arriving");
      release = window.setTimeout(settle, transition);
    }
    started = true;
    onScroll();
    syncVisibility();
  };
}
