/*
파일명: project.ts
경로: src/scripts/project.ts
목적: 프로젝트별 예시의 초기값을 표시하고 목차 탐색을 연결함
작성자: AI전략팀
작성일: 2026-12-22
수정일: 2026-12-27
*/

import "./theme";
import { setupExamples } from "./examples";
import { trackSection } from "./section-nav";

const demo = document.querySelector<HTMLElement>("article .demo");
if (demo) {
  demo.hidden = false;
  setupExamples(demo);
}
trackSection([...document.querySelectorAll<HTMLAnchorElement>("aside nav a")]);
