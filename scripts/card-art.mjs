/*
파일명: card-art.mjs
경로: scripts/card-art.mjs
목적: 정적 표지와 스크롤 시 재생할 SVG에 같은 도안을 제공함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
import { toolArt } from "./art-tools.mjs";
import { demoArt } from "./art-demos.mjs";

export function cardArt(slug) {
  return toolArt(slug) || demoArt(slug);
}
