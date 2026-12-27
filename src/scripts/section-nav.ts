/*
파일명: section-nav.ts
경로: src/scripts/section-nav.ts
목적: 홈과 프로젝트 목차에서 읽고 있는 구간을 표시함
작성자: AI전략팀
작성일: 2026-12-22
수정일: 2026-12-22
*/

export function trackSection(links: HTMLAnchorElement[]) {
  const header = document.querySelector<HTMLElement>(".site-header")!;
  const sections = links.map(link => document.getElementById(link.hash.slice(1))!);
  let activeIndex = -1;
  function markSection() {
    // 인접 구간이 함께 보일 때 헤더 아래의 기준선을 지나는 항목을 선택함
    const line = header.offsetHeight + window.innerHeight * .2;
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= line) current = index;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
      // 짧은 구간 때문에 여러 링크가 문서 끝에 도착한 경우에만 선택한 항목을 우선함
      const target = links.findIndex(link => link.hash === location.hash);
      const atTarget = target >= 0 && sections[target].getBoundingClientRect().top >= header.offsetHeight - 1;
      current = atTarget ? target : sections.length - 1;
    }
    if (current === activeIndex) return;
    activeIndex = current;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  markSection();
  window.addEventListener("scroll", markSection, { passive: true });
  window.addEventListener("resize", markSection);
  window.addEventListener("hashchange", markSection);
  return markSection;
}
