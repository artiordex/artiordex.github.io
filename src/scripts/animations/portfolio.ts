/*
파일명: portfolio.ts
경로: src/scripts/animations/portfolio.ts
목적: 직무별 무대와 스크롤, 프로젝트 전환을 제어함
작성자: AI전략팀
작성일: 2026-12-22
수정일: 2026-12-28
*/

import { translate } from "../language";
import { setupStage } from "./hero/stage";

const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// 히어로의 재생이 끝난 뒤에도 첫 진입 시 제목과 마침표를 한 번만 표시한다.
if (typeof IntersectionObserver === "function" && typeof Element.prototype.animate === "function") {
  const titles = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .25) continue;
      const title = entry.target;
      titles.unobserve(title);
      if (reduced.matches) continue;
      title.animate([
        { opacity: 0, transform: "translateY(.42em)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { id: "title-rise", duration: 620, easing: "cubic-bezier(.19,.82,.21,1)" });
      title.querySelector("span")?.animate([
        { opacity: 0, transform: "translateY(-.55em)" },
        { opacity: 1, transform: "translateY(0)", offset: .5 },
        { transform: "translateY(-.12em)", offset: .73 },
        { transform: "translateY(0)" },
      ], { id: "title-dot", delay: 260, duration: 450, fill: "backwards", easing: "ease-in-out" });
    }
  }, { threshold: .25 });
  document.querySelectorAll("#about-title, #work-title").forEach(title => titles.observe(title));
}

function revealOnScroll(signal: AbortSignal) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      // 모듈 로딩 전에 관찰을 시작한 영상 카드에도 배치 전환과 겹치는 등장 효과를 적용하지 않음
      if (entry.target.classList.contains("skill-stage")) continue;
      if (entry.target.getBoundingClientRect().top < 45) continue;
      entry.target.classList.add("arrive");
      entry.target.addEventListener("animationend", event => {
        if (event.target === entry.target) entry.target.classList.remove("arrive");
      }, { signal });
    }
  }, { rootMargin: "0px 0px -20px 0px" });
  document.querySelectorAll(".roles article,.note-list details,.youtube,.networks a,.contact-main,.to-top").forEach(item => observer.observe(item));
  signal.addEventListener("abort", () => {
    observer.disconnect();
    document.querySelectorAll(".arrive").forEach(item => item.classList.remove("arrive"));
  });
}

export function setupMotion() {
  // 관찰 API가 없는 웹뷰에서는 정적 소개와 나머지 조작을 유지함
  if (typeof IntersectionObserver !== "function" || typeof ResizeObserver !== "function") {
    root.dataset.motion = "off";
    return;
  }
  const toggle = document.querySelector<HTMLButtonElement>(".motion-toggle")!;
  // Inside는 방문할 때마다 재생하고, 장면을 지정한 주소는 setupInside에서 정지한다.
  const inside = !!document.getElementById("identity");
  if (inside) root.dataset.motion = "on";
  const playStage = setupStage(() => {
    paused = true;
    apply();
  });
  let paused = root.dataset.motion === "off";
  let playOnce = inside && !paused;
  let active: AbortController | undefined;

  function apply() {
    const enabled = !paused && (!reduced.matches || playOnce);
    root.dataset.motion = enabled ? "on" : "off";
    toggle.hidden = false;
    toggle.title = translate(enabled ? "자동 움직임 멈추기" : "자동 움직임 켜기");
    toggle.setAttribute("aria-label", toggle.title);
    active?.abort();
    playStage(enabled);
    if (!enabled || reduced.matches) return;
    active = new AbortController();
    revealOnScroll(active.signal);
  }
  apply();
  toggle.addEventListener("click", () => {
    const replay = toggle.classList.contains("finished");
    paused = root.dataset.motion === "on";
    // 기기 설정이 동작 줄이기여도 사용자가 재생을 선택한 동안은 허용함
    playOnce = reduced.matches && !paused;
    apply();
    if (replay || inside) return;
    try {
      localStorage.setItem("shiwoo-motion", paused ? "off" : "on");
    } catch { /* 현재 탭에서는 설정을 유지함 */ }
  });
  reduced.addEventListener("change", () => {
    playOnce = false;
    apply();
  });
}

// 본문 노드는 그대로 두고 화면에 들어온 문장부터 실제 줄바꿈에 맞춰 잉크를 드러냄
const profile = document.querySelector<HTMLElement>(".profile-layout");
if (profile && typeof IntersectionObserver === "function" && typeof profile.animate === "function") {
  const layout = profile;
  const inside = !!document.getElementById("identity");
  const parts = [...layout.querySelectorAll<HTMLElement>(".greeting,.profile-intro,.bio p,.profile-tags,.profile-links")];
  const seen = new Set<HTMLElement>();
  const animations: Animation[] = [];
  const caret = document.createElement("span");
  caret.className = "profile-caret";
  caret.setAttribute("aria-hidden", "true");
  layout.append(caret);
  let nextAt = 0;

  function finish() {
    for (const animation of animations.splice(0)) animation.cancel();
    nextAt = 0;
  }

  function typeLine(line: HTMLElement, delay: number) {
    const origin = layout.getBoundingClientRect();
    const box = line.getBoundingClientRect();
    const frames: Keyframe[] = [{clipPath:"polygon(0 0,100% 0,100% 0,0 0,0 0,0 0)"}];
    const positions: Keyframe[] = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node as Text;
      let offset = 0;
      for (const char of text.data) {
        range.setStart(text, offset);
        offset += char.length;
        range.setEnd(text, offset);
        const rect = range.getBoundingClientRect();
        if (!rect.width) continue;
        const x = rect.right - box.left;
        const y = Math.max(0, rect.top - box.top - 2);
        const bottom = rect.bottom - box.top + 2;
        frames.push({clipPath: `polygon(0 0,100% 0,100% ${y}px,${x}px ${y}px,${x}px ${bottom}px,0 ${bottom}px)`});
        const cursor = (left: number) => ({
          opacity: 1, transform: `translate(${left - origin.left}px,${rect.top - origin.top}px) scaleY(${rect.height})`,
        });
        if (!positions.length) positions.push(cursor(rect.left));
        positions.push(cursor(rect.right));
      }
    }
    if (!positions.length) return 0;
    const letters = frames.length - 1;
    const duration = Math.min(760, letters * (line.matches(".greeting") ? 43 : line.matches(".profile-intro") ? 25 : 10));
    const timing = {duration, delay, easing: `steps(${letters}, end)`};
    animations.push(line.animate(frames, {...timing, id:"profile-type", fill:"backwards"}), caret.animate(positions, timing));
    return duration + 55;
  }

  function reveal(part: HTMLElement) {
    if (seen.has(part) || layout.matches(":focus-within") || document.hidden) return;
    if (!inside && (root.dataset.motion !== "on" || reduced.matches)) return;
    seen.add(part);
    const now = performance.now();
    const delay = Math.max(0, nextAt - now);
    if (part.matches(".profile-tags,.profile-links")) {
      const links = part.matches(".profile-links");
      [...part.children].forEach((child, index) => {
        const frames = reduced.matches
          ? [{color:"#fca311"}, {color:getComputedStyle(child).color}]
          : links
            ? [{clipPath:"inset(-5px 100% -5px -5px)"}, {clipPath:"inset(-5px)"}]
            : [{opacity:0, transform:"translateY(9px) scale(.92)"},
               {opacity:1, transform:"translateY(-2px) scale(1.04)", offset:.7}, {transform:"none"}];
        animations.push(child.animate(frames, {
          id: links ? "profile-link" : "profile-tag", duration: 420,
          delay: delay + index * (links ? 130 : 78), easing:"ease-out", fill:reduced.matches ? "none" : "backwards",
        }));
      });
      nextAt = now + delay + 420;
    } else if (reduced.matches) {
      // 동작 줄이기에서는 본문 전체를 읽을 수 있게 유지하고 문장별로 색만 바꿈
      animations.push(part.animate([
        {color:getComputedStyle(part).color}, {color:"#ffbc4e", offset:.25}, {color:getComputedStyle(part).color},
      ], {id:"profile-ink", delay, duration:740, easing:"ease-in-out"}));
      nextAt = now + delay + 280;
    } else {
      nextAt = now + delay + typeLine(part,delay);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === layout && !entry.isIntersecting) {
        finish();
        seen.clear();
      } else if (entry.target !== layout && entry.isIntersecting && entry.intersectionRatio >= .15) {
        reveal(entry.target as HTMLElement);
      }
    }
  }, {threshold:[0,.15]});
  function observe() {
    observer.disconnect();
    finish();
    seen.clear();
    observer.observe(layout);
    parts.forEach(part=>observer.observe(part));
  }
  void document.fonts.ready.then(observe);
  document.addEventListener("portfolio-language", observe);
  window.addEventListener("resize", finish);
  layout.addEventListener("focusin", finish);
  layout.addEventListener("pointerdown", finish);
  reduced.addEventListener("change", finish);
  new MutationObserver(finish).observe(root, {attributes:true, attributeFilter:["data-motion"]});
}

const expertise = document.querySelector<HTMLElement>("#expertise > .wrap:not(.split) > .roles");
if (expertise && typeof IntersectionObserver === "function") {
  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    preload.disconnect();
    import("./expertise").then(module => module.present(expertise)).catch(() => {
      // 영상 모듈을 불러오지 못해도 전문 분야 설명은 남겨 둠
    });
  }, {rootMargin:"650px"});
  preload.observe(expertise);
}
