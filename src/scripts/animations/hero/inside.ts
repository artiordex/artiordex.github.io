/*
파일명: inside.ts
경로: src/scripts/animations/hero/inside.ts
목적: 다섯 장면의 시간축을 재생하고 마지막 서명에서 멈춤
작성자: AI전략팀
작성일: 2026-12-26
수정일: 2026-12-27
*/
import { observeHero } from "./visibility";
import { deskRoles, deskPhase, deskStill, beats } from "./displays";
import { createLettering } from "./lettering";
import { announcements } from "./study";
import { createProcess } from "./process";
import {
  at,
  arc,
  glide,
  marks,
  playbackTime,
  frameTime,
  query,
  show,
  span,
  stills,
  transform,
  studioDelay,
  signatureDelay,
  studyIndex,
  studyStills,
  studyMarks,
  diveStart,
  deskStart,
} from "./motion";

import { translate } from "../../language";

const thoughts = [
  ["시선이 닿는 순서까지", "생각하며 화면을 그립니다."],
  ["업무 흐름을 따라가며", "막히는 지점을 찾습니다."],
  ["누구의 어떤 문제를", "먼저 풀지 정합니다."],
  ["직접 코드를 쓰고", "만든 기능을 써 봅니다."],
  ["질문을 기록하고,", "생각을 설계하고, 직접 만듭니다."],
];

export function setupInside(hero: HTMLElement, hold: () => void) {
  const get = query(hero);
  const svg = get(".print"),
    cursor = get("#pen-pointer"),
    ring = get("#click-ring");
  const identity = get<HTMLElement>("#identity");
  const art = get<SVGImageElement>("#desk-art");
  const outline = get("#desk-outline");
  let artwork: "idle" | "loading" | "ready" | "failed" = "idle";
  function loadDesk() {
    artwork = "loading";
    art.setAttribute("href", new URL("../../../../inside/workspace.webp", import.meta.url).href);
  }
  art.addEventListener("load", () => {
    artwork = "ready";
    show(art, 1);
    show(outline, 0);
  });
  art.addEventListener("error", () => { artwork = "failed"; });
  window.addEventListener("online", () => {
    if (artwork === "failed" && chapter === 1) loadDesk();
  });
  const lettering = createLettering(hero);
  const process = createProcess(hero);
  const editions = [...hero.querySelectorAll<HTMLButtonElement>("[data-edition]")];
  const roles = [...hero.querySelectorAll<HTMLButtonElement>(".identities button")];
  const text = get<HTMLElement>(".statement");
  const status = get<HTMLElement>("#story-status");
  const bar = get<HTMLElement>(".editions");
  const surface = get<HTMLButtonElement>(".paper-link");
  const onward = get<HTMLButtonElement>(".follow-role");
  const toggle = get<HTMLButtonElement>(".motion-toggle");
  const small = matchMedia("(max-width:740px)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const view = new URLSearchParams(location.search).get("view");
  const preview = editions.findIndex((button) => button.dataset.edition === view);
  if (preview >= 0) document.documentElement.dataset.motion = "off";
  const end = marks[5];
  let visible = false,
    enabled = false,
    initialized = false,
    studyOnly = false;
  let request = 0,
    last = 0,
    t = 0,
    chapter = 0,
    role = -1;
  let x = 0,
    y = 0,
    dx = 0,
    dy = 0;
  let touch: { x: number; y: number } | undefined;
  let copyIndex = -2;
  function writeCaption() {
    const desk = t >= deskStart && t < marks[2];
    const phase = deskPhase(t - deskStart);
    const automatic = role < 0 && desk;
    const index = automatic ? deskRoles[phase] : role;
    if (copyIndex !== index) {
      const [line1, line2] = thoughts[index < 0 ? 4 : index];
      text.lang = document.documentElement.dataset.language || "ko";
      text.replaceChildren(translate(line1), document.createElement("br"), translate(line2));
      copyIndex = index;
    }
    const start = deskStart + beats[phase];
    const enter = automatic ? glide(t, start, start + 310) : 1;
    const leave =
      automatic && phase < 3 ? glide(t, deskStart + beats[phase + 1] - 160, deskStart + beats[phase + 1]) : 0;
    text.style.transform = `translateY(${(1 - enter - leave) * 0.44}em)`;
    text.style.clipPath = automatic ? `inset(${leave * 100}% 0 ${(1 - enter) * 100}% 0)` : "";
  }
  async function localize() {
    copyIndex = -2;
    writeCaption();
    if (document.documentElement.dataset.language === "ko" && !hero.lang) return;
    try {
      const { applyHeroLanguage } = await import("./hero-language");
      applyHeroLanguage(hero);
      status.textContent = "";
      delete surface.dataset.stage;
      controls();
      render();
    } catch { /* 번역을 불러오지 못해도 기본 장면은 계속 재생함 */ }
  }
  document.addEventListener("portfolio-language", localize);
  function describe(i: number) {
    role = i;
    roles.forEach((button, i) => button.setAttribute("aria-pressed", String(i === role)));
  }
  function controls() {
    const finished = t >= end;
    toggle.classList.toggle("finished", finished);
    const label = translate(finished ? "처음부터 다시 보기" : enabled ? "자동 움직임 멈추기" : "자동 움직임 켜기");
    if (toggle.title !== label) {
      toggle.title = label;
      toggle.setAttribute("aria-label", label);
    }
  }
  function render() {
    const mobile = small.matches;
    const scene = marks.slice(1).findIndex((until) => t < until);
    const current = scene < 0 ? 4 : scene;
    // 자동 재생은 책상 전환 6초 전에 원화를 준비하고 정지 상태에서는 필요한 장면만 요청함
    if (current === 1 && chapter !== 1 && artwork === "failed") loadDesk();
    if (artwork === "idle" && (current === 1 || (enabled && current === 0 && t >= 2200))) loadDesk();
    if (current !== chapter) {
      chapter = current;
      editions.forEach((button, i) => button.setAttribute("aria-pressed", String(i === chapter)));
    }
    const progress = span(playbackTime(t), playbackTime(marks[chapter]), playbackTime(marks[chapter + 1]));
    bar.style.setProperty("--read", String(progress));
    const state = { t, mobile, dx, dy, role };
    writeCaption();
    const handoff = lettering(state);
    const point = process({ ...state, t: t - studioDelay }) ?? handoff;
    show(cursor, point ? (point.opacity ?? 1) : 0);
    if (point) {
      const press = point.press ?? 0;
      transform(cursor, at(point.x, point.y, (point.size ?? 1) * (1 - 0.18 * arc(press)), point.angle ?? 0));
      show(ring, arc(press));
      ring.setAttribute("r", String(8 + 84 * press));
    }
    svg.style.overflow = t < 3460 || (t > diveStart && t < signatureDelay + 28950) ? "hidden" : "visible";
    const poster = t > 4100 && t < 8140,
      book = t > deskStart && t < diveStart - 150,
      note = t > 22550 && t < 24000;
    surface.hidden = !(poster || book || note);
    if (!surface.hidden && surface.dataset.stage !== String(current)) {
      surface.dataset.stage = String(current);
      surface.setAttribute(
        "aria-label",
        translate(poster ? "노트 펼치기" : book ? "질문 살펴보기" : "주간 보고서 자동화 과정 보기"),
      );
    }
    onward.hidden = role < 0 || surface.hidden || note;
    if (!onward.hidden) {
      const label = roles[role].textContent + translate(poster ? "의 기록 보기 →" : "의 질문 보기 →");
      if (onward.textContent !== label) onward.textContent = label;
      onward.style.left = (mobile ? (poster ? 1.3 : 98.2) : poster ? 63.6 : 0.4) + "%";
      onward.style.top = (mobile ? (poster ? 83 : 0) : poster ? 80.6 : 81.9) + "%";
      onward.style.translate = mobile && book ? "-100% 0" : "";
    }
    if (t === end) controls();
  }
  function tick(now: number) {
    const delta = last ? Math.min(now - last, 250) : 0;
    last = now;
    t = Math.min(studyOnly ? studyStills[4] : end, frameTime(playbackTime(t) + delta));
    const follow = 1 - Math.exp(-delta / 145);
    dx += (x - dx) * follow;
    dy += (y - dy) * follow;
    render();
    if (studyOnly && t >= studyStills[4]) {
      status.textContent = translate(announcements[4]);
      studyOnly = false;
      return;
    }
    if (t < end) request = requestAnimationFrame(tick);
    else status.textContent = translate("아티올덱스의 전략, 컨설팅, 디자인, 개발을 맡은 민시우입니다");
  }
  function sync() {
    cancelAnimationFrame(request);
    last = 0;
    if (visible && (enabled || studyOnly) && t < end && !document.hidden)
      request = requestAnimationFrame(tick);
  }
  function layout() {
    svg.setAttribute("viewBox", small.matches ? "0 0 1000 1490" : "0 0 1500 790");
    render();
  }
  function navigate(next: number) {
    // 재생 중에는 장면의 입구로, 정지 상태에서는 읽기 좋은 대표 시점으로 이동함
    const active = document.activeElement;
    if (active instanceof HTMLElement && identity.contains(active) && active.matches(":focus-visible"))
      editions[next].focus({ preventScroll: true });
    studyOnly = false;
    t = enabled ? marks[next] : stills[next];
    status.textContent = next === 3 && !enabled ? translate(announcements[0]) : editions[next].textContent!;
    controls();
    render();
    sync();
  }

  hero.addEventListener("pointermove", (event) => {
    if (!enabled || event.pointerType !== "mouse" || t >= end) return;
    const rect = hero.getBoundingClientRect();
    x = (2 * (event.clientX - rect.left)) / rect.width - 1;
    y = (2 * (event.clientY - rect.top)) / rect.height - 1;
  });
  hero.addEventListener("pointerleave", () => {
    x = y = 0;
  });
  identity.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") touch = { x: event.clientX, y: event.clientY };
  });
  identity.addEventListener("pointercancel", () => {
    touch = undefined;
  });
  identity.addEventListener("pointerup", (event) => {
    if (!touch) return;
    const delta = event.clientX - touch.x;
    const v = event.clientY - touch.y;
    touch = undefined;
    if (Math.abs(delta) > 48 && Math.abs(delta) > Math.abs(v) * 1.5)
      navigate((chapter + (delta < 0 ? 1 : 4)) % 5);
  });
  editions.forEach((button, i) => {
    button.onclick = () => navigate(i);
    button.onkeydown = (event) => {
      const key = event.key;
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
      event.preventDefault();
      const next = key === "Home" ? 0 : key === "End" ? 4 : (i + (key === "ArrowLeft" ? 4 : 1)) % 5;
      editions[next].focus({ preventScroll: true });
      navigate(next);
    };
  });
  roles.forEach((button, i) => {
    button.onclick = () => {
      if (enabled) hold();
      describe(role === i ? -1 : i);
      status.textContent = thoughts[role < 0 ? 4 : role].map(translate).join(" ");
      t = stills[chapter];
      render();
    };
  });
  hero.addEventListener("focusin", (event) => {
    const el = event.target;
    if (
      enabled &&
      t < end &&
      el instanceof HTMLElement &&
      el.matches(":focus-visible") &&
      !el.closest(".motion-toggle")
    )
      hold();
  });
  onward.onclick = surface.onclick = () => navigate(chapter + 1);
  get<HTMLButtonElement>(".study-switch").onclick = () => {
    const current = studyIndex(t);
    const next = (current + 1) % studyStills.length;
    if (!enabled && (reduced.matches || document.activeElement?.matches(".study-switch:focus-visible"))) {
      studyOnly = false;
      t = studyStills[next];
      status.textContent = translate(announcements[next]);
    } else {
      studyOnly = !enabled;
      t = next === 0 ? studyMarks[0] : studyMarks[next] - (next === 1 ? 550 : next === 3 ? 420 : 150);
      status.textContent = next === 0 ? translate("고객의 질문부터 다시 봅니다") : translate(announcements[next]);
    }
    render();
    sync();
  };
  // 서명에서 모션 환경설정을 덮어쓰지 않고 이 히어로의 시간축만 되감음
  function replay() {
    describe(-1);
    t = 0;
    dx = dy = x = y = 0;
    status.textContent = translate("처음부터 다시 재생합니다");
    controls();
    render();
    sync();
  }
  toggle.addEventListener(
    "click",
    (event) => {
      if (t !== end) return;
      if (!enabled) { t = stills[0]; describe(-1); return; }
      event.stopImmediatePropagation();
      replay();
    },
    true,
  );
  observeHero(hero, active => {
    visible = active;
    sync();
  });
  small.addEventListener("change", layout);
  return (play: boolean) => {
    enabled = play;
    if (play && chapter === 1 && role >= 0) {
      t = deskStart + deskStill(role);
      describe(-1);
    }
    studyOnly = false;
    if (!initialized) {
      hero.classList.add("story-ready");
      initialized = true;
      if (!enabled) t = stills[Math.max(0, preview)];
      layout();
      void localize();
    } else if (play && (t >= end || (t === stills[0] && role === -1))) {
      replay();
      return;
    } else if (!play && reduced.matches && t < end) {
      t = stills[chapter];
    }
    controls();
    render();
    sync();
  };
}
