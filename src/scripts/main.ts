/*
=============================================================================
파일명: main.ts
경로: src/scripts/main.ts
목적: 메뉴 탐색과 프로젝트 필터를 제어함
작성자: AI전략팀
작성일: 2025-12-12
수정일: 2026-12-27
=============================================================================
*/

import "./archive";
import "./journal";
import "./now";
import { bindCopy } from "./clipboard";
import "./reader";
import { trackSection } from "./section-nav";
import { setupMotion } from "./animations/portfolio";

const root = document.documentElement;
const header = document.querySelector<HTMLElement>(".site-header")!;
const menu = document.querySelector<HTMLButtonElement>(".menu-toggle")!;
const nav = document.querySelector<HTMLElement>("#site-nav")!;
const links = [...header.querySelectorAll<HTMLAnchorElement>("#site-nav a, .contact-link")];
const markSection = trackSection([header.querySelector<HTMLAnchorElement>(".brand")!, ...links]);

function setMenu(open: boolean) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}

root.classList.add("enhanced");
menu.hidden = false;
header.querySelector(".language select")?.addEventListener("focus", () => setMenu(false));
menu.addEventListener("click", () => {
  const open = !nav.classList.contains("open");
  setMenu(open);
  if (open) links[0].focus({ preventScroll: true });
});
document.addEventListener("click", event => {
  const target = event.target;
  if (target instanceof Element && (!header.contains(target) || target.closest("a"))) setMenu(false);
});
header.addEventListener("focusout", event => {
  if (event.relatedTarget instanceof Node && !header.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
window.matchMedia("(max-width: 740px)").addEventListener("change", () => setMenu(false));

document.getElementById("archive")!.addEventListener("gallerychange", markSection);
setupMotion();

const copy = document.querySelector<HTMLButtonElement>("[data-copy-email]")!;
const email = document.querySelector<HTMLElement>(".email span")!;
const status = document.querySelector<HTMLElement>(".copy-status")!;
copy.hidden = false;
bindCopy(copy, email.textContent!, copied => {
  if (copied) {
    status.textContent = "주소를 복사했습니다.";
  } else {
    // 복사가 제한된 환경에서는 주소만 선택해 운영체제의 복사 기능으로 이어짐
    const selection = window.getSelection();
    if (document.activeElement === copy) selection?.selectAllChildren(email);
    status.textContent = "주소를 선택해 직접 복사해 주세요.";
  }
});

// 히어로에서는 포스터를 비워 두고 본문에서만 빠른 메뉴를 화면 우측에 고정함
const quick = document.querySelector<HTMLElement>(".quick-menu");
if (quick) {
  const toggle = quick.querySelector<HTMLButtonElement>(".quick-toggle")!;
  const footer = quick.closest("footer")!;
  const collapse = () => toggle.setAttribute("aria-expanded", "false");
  const dock = () => {
    const floating = window.scrollY > innerHeight * .55 && footer.getBoundingClientRect().top > innerHeight - 24;
    quick.classList.toggle("floating", floating);
    if (!floating && toggle.getAttribute("aria-expanded") === "true") collapse();
  };
  toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded",
    String(toggle.getAttribute("aria-expanded") !== "true")));
  document.addEventListener("click", event => {
    if (event.target instanceof Element && !toggle.contains(event.target)) collapse();
  });
  quick.addEventListener("focusout", event => {
    if (!quick.contains(event.relatedTarget as Node | null)) collapse();
  });
  quick.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      collapse();
      toggle.focus({preventScroll:true});
    }
  });
  window.addEventListener("scroll", dock, {passive:true});
  window.addEventListener("resize", dock);
  document.getElementById("archive")!.addEventListener("gallerychange", dock);
  dock();
}

// 헤더에서 멀리 떨어진 구간으로 이동할 때도 같은 리듬으로 감속한다.
let sectionFrame = 0;
function cancelSectionScroll() {
  cancelAnimationFrame(sectionFrame);
  sectionFrame = 0;
}
for (const event of ["wheel", "touchstart", "pointerdown", "keydown", "popstate", "hashchange", "pagehide"]) {
  window.addEventListener(event, cancelSectionScroll, { passive: true });
}
header.addEventListener("click", event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
  const target = link && document.getElementById(link.hash.slice(1));
  if (!target || !link) return;
  cancelSectionScroll();
  setMenu(false);
  const short = matchMedia("(prefers-reduced-motion: reduce)").matches;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(history.state, "", link.hash);
  const start = scrollY;
  const destination = () => Math.max(0, Math.min(
    document.documentElement.scrollHeight - innerHeight,
    target.getBoundingClientRect().top + scrollY - header.offsetHeight
  ));
  const duration = short ? 340 : Math.min(1150, 580 + Math.sqrt(Math.abs(destination() - start)) * 6);
  let started: number | undefined;
  const move = (now: number) => {
    started ??= now;
    const t = Math.min(1, Math.max(0, (now - started) / duration));
    const eased = t * t * (3 - 2 * t);
    window.scrollTo({top: start + (destination() - start) * eased, behavior: "instant"});
    if (t < 1) {
      sectionFrame = requestAnimationFrame(move);
      return;
    }
    sectionFrame = 0;
    markSection();
    if (!target.hasAttribute("tabindex")) {
      target.tabIndex = -1;
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), {once: true});
    }
    target.focus({preventScroll: true});
  };
  sectionFrame = requestAnimationFrame(move);
});
