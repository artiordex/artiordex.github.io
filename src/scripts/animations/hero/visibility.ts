/*
파일명: visibility.ts
경로: src/scripts/animations/hero/visibility.ts
목적: 첫 화면이 실제로 보이는 동안만 각 히어로의 시계를 실행함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
export function observeHero(hero: HTMLElement, onChange: (active: boolean) => void) {
  const dialog = document.querySelector<HTMLDialogElement>(".case-reader");
  let inViewport = false;
  let active = false;
  function sync() {
    const visible = inViewport && !document.hidden && !dialog?.open;
    if (visible === active) return;
    active = visible;
    onChange(active);
  }
  new IntersectionObserver(entries => {
    inViewport = entries[entries.length - 1].isIntersecting;
    sync();
  }).observe(hero);
  if (dialog) new MutationObserver(sync).observe(dialog, { attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", sync);
}
