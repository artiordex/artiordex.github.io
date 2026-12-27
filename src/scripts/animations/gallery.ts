/*
파일명: gallery.ts
경로: src/scripts/animations/gallery.ts
목적: 화면에 다가오는 표지의 도안을 한 번 불러오고 보이는 카드만 움직임
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { translate } from "../language";
export function setupGallery(panel: HTMLElement, cards: HTMLElement[]) {
  if (typeof IntersectionObserver !== "function") return;

  // 첫 일곱 표지는 본문에 있고 이후 도안만 한 묶음으로 불러옴
  panel.classList.add("defer-art");
  const drawings = panel.querySelectorAll<SVGSVGElement>("svg[data-drawing]");
  const preload = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    preload.disconnect();
    // 느린 연결에서 모션 코드가 도착하기 전에도 표지가 보이도록 함
    const showStills = () => panel.classList.remove("defer-art");
    const fallback = window.setTimeout(showStills, 1500);
    import("../../../scripts/card-art.mjs").then(({ cardArt }) => {
      for (const svg of drawings) {
        // 빌드에서 검증한 로컬 도안만 삽입하며 검색어나 주소를 도형에 전달하지 않음
        svg.innerHTML = cardArt(svg.dataset.drawing!);
      }
      panel.classList.add("defer-art");
    }).catch(showStills).finally(() => window.clearTimeout(fallback));
  }, { rootMargin: "190px 0px" });
  for (const drawing of drawings) preload.observe(drawing);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const inside = !!document.getElementById("identity");
  const button = panel.querySelector<HTMLButtonElement>(".gallery-motion")!;
  const label = button.querySelector("span")!;
  let userPaused = false;
  let manualPlay = false;
  try {
    userPaused = localStorage.getItem("shiwoo-gallery") === "off";
  } catch { /* 저장소를 사용하지 못해도 현재 탭에서는 조작할 수 있음 */ }

  const isPaused = () => userPaused || (reduced.matches && !manualPlay);
  function apply() {
    const paused = isPaused();
    const available = !document.hidden && !document.querySelector(".case-reader[open]");
    button.setAttribute("aria-pressed", String(paused));
    label.textContent = translate(paused ? "모션 재생" : "모션 멈춤");
    panel.classList.toggle("motion-active", !paused);
    panel.classList.toggle("playing", !paused && available);
    // 자동 재생을 줄여도 Inside에서는 직접 가리킨 그림만 한 번 반응함
    panel.classList.toggle("reactive", inside && available && paused && !userPaused);
  }
  button.hidden = false;
  button.addEventListener("click", () => {
    userPaused = !isPaused();
    manualPlay = !userPaused;
    apply();
    try {
      if (userPaused) localStorage.setItem("shiwoo-gallery", "off");
      else localStorage.removeItem("shiwoo-gallery");
    } catch { /* 탭에서만 유지함 */ }
  });
  reduced.addEventListener("change", () => {
    manualPlay = false;
    apply();
  });
  document.addEventListener("visibilitychange", apply);
  const dialog = document.querySelector(".case-reader");
  if (dialog) new MutationObserver(apply).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  apply();

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.classList.toggle("in-view", isIntersecting);
      if (isIntersecting) target.classList.add("seen");
    }
  });
  for (const card of cards) {
    observer.observe(card);
    const link = card.querySelector<HTMLElement>(":scope > .project-link")!;
    const art = link.querySelector<SVGSVGElement>(".art")!;
    link.addEventListener("pointermove", event => {
      if (event.pointerType === "touch" || !panel.classList.contains("playing")) return;
      const box = link.getBoundingClientRect();
      art.style.setProperty("--pan-x", ((event.clientX - box.left) / box.width - .5) * 7 + "%");
      art.style.setProperty("--pan-y", ((event.clientY - box.top) / box.height - .5) * 8 + "%");
    });
    link.addEventListener("pointerleave", () => {
      art.style.removeProperty("--pan-x");
      art.style.removeProperty("--pan-y");
    });
  }
}
