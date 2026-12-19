/*
=============================================================================
파일명: main.ts
경로: src/scripts/main.ts
목적: 스크롤 위치에 따라 현재 메뉴를 표시함
작성자: AI전략팀
작성일: 2025-12-12
수정일: 2026-12-20
=============================================================================
*/

import "@/scss/main.scss";

const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>(".site-nav a[href^='#']"));
const observedSections = navLinks
  .map((link) => document.querySelector<HTMLElement>(link.hash))
  .filter((section): section is HTMLElement => section !== null);

if ("IntersectionObserver" in window && observedSections.length > 0) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visibleSection = entries
        .filter((entry) => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];

      if (!visibleSection) return;

      for (const link of navLinks) {
        const isCurrent = link.hash === `#${visibleSection.target.id}`;
        if (isCurrent) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    },
    { rootMargin: "-28% 0px -58% 0px", threshold: [0, 0.15, 0.4, 0.7] }
  );

  for (const section of observedSections) sectionObserver.observe(section);
}
