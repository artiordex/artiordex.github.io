/*
파일명: hero-language.ts
경로: src/scripts/animations/hero/hero-language.ts
목적: 재생 위치를 유지하며 히어로 안의 지면과 화면 문구를 현지화함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import rows from "../../../data/hero-translations.json";
import { dictionary, translate } from "../../language";

const words = new Set(rows.map(row => row[0]));
for (const row of rows) dictionary.set(row[0], row);
const original = new WeakMap<Text, string>();
const labels = new WeakMap<Element, string>();

// 원래 도형의 폭을 넘는 번역만 줄이고 포스터의 기준선은 유지한다.
function fitText(node: SVGTextContentElement, key: string) {
  if (node.closest("defs") || node.closest("#pen-word")) return;
  const width = node.closest("#principle-titles") ? 500 :
    node.closest("#client-followup") ? 800 :
    node.closest("#rules-panel") ? 258 :
    node.closest("#flow-steps") ? 191 :
    node.closest("#papers") ? 213 :
    node.id === "report-status" ? 272 :
    node.id === "client-question" ? 810 :
    node.id.startsWith("idea-") ? 690 :
    key === "What if?" ? 150 : 0;
  if (!width) return;
  node.removeAttribute("textLength");
  if (translate(key) !== key && node.getComputedTextLength() > width) {
    node.setAttribute("lengthAdjust", "spacingAndGlyphs");
    node.setAttribute("textLength", String(width));
  }
}

export function applyHeroLanguage(hero: HTMLElement) {
  const lang = document.documentElement.dataset.language || "ko";
  hero.lang = lang;
  const summary = hero.querySelector("#identity > .sr-only")!;
  original.set(summary.firstChild as Text, original.get(summary.firstChild as Text) ?? summary.textContent!);
  summary.firstChild!.nodeValue = lang === "ko" ? original.get(summary.firstChild as Text)! :
    rows.slice(-6).map(row => translate(row[0])).join(" ");
  const nodes = hero.querySelectorAll("svg text, svg tspan, .signoff p, .signoff a, .identities button, .mind-kicker, .inside-static a");
  for (const node of nodes) {
    if (node.closest("#pen-word, #study-cta, #week-label")) continue;
    for (const child of node.childNodes) {
      if (!(child instanceof Text)) continue;
      const source = original.get(child) ?? child.data;
      const key = source.trim();
      if (!words.has(key)) continue;
      original.set(child, source);
      child.data = source.replace(key, translate(key));
      if (node instanceof SVGTextContentElement) fitText(node, key);
    }
  }
  for (const node of hero.querySelectorAll(".identities, .signoff p, .mind-kicker")) {
    node.setAttribute("lang", lang === "ko" ? "en" : lang);
  }
  for (const node of hero.querySelectorAll(".identities, .editions")) {
    const label = labels.get(node) ?? node.getAttribute("aria-label")!;
    labels.set(node, label);
    node.setAttribute("aria-label", translate(label));
  }

  const clip = hero.querySelector<SVGGElement>("#pen-word > g")!;
  const alternate = !["ko", "en"].includes(lang);
  clip.querySelector("#pen-local")?.remove();
  for (const el of clip.children) (el as SVGElement).style.display = alternate ? "none" : "";
  if (alternate) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "text");
    line.id = "pen-local";
    line.setAttribute("y", "42");
    line.setAttribute("lengthAdjust", "spacingAndGlyphs");
    line.textContent = translate("What if?");
    line.setAttribute("textLength","182");
    clip.append(line);
  }
}
