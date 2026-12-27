/*
파일명: theme.ts
경로: src/scripts/theme.ts
목적: 기본 및 어두운 화면 설정을 페이지 간에 유지함
작성자: AI전략팀
작성일: 2026-12-22
수정일: 2026-12-27
*/
import "./language";

const root = document.documentElement;
const theme = document.querySelector<HTMLButtonElement>(".theme-toggle")!;
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;

function applyTheme(dark: boolean) {
  root.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
  theme.title = dark ? "기본 모드로 전환" : "다크 모드로 전환";
  themeColor.content = dark ? "#000000" : "#14213d";
}

applyTheme(root.dataset.theme === "dark");
theme.hidden = false;
theme.addEventListener("click", () => {
  applyTheme(root.dataset.theme !== "dark");
  try {
    localStorage.setItem("shiwoo-theme", root.dataset.theme!);
  } catch {
    // 브라우저에서 저장을 차단해도 현재 페이지의 테마는 유지함
  }
});
