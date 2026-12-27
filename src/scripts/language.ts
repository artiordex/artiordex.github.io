/*
파일명: language.ts
경로: src/scripts/language.ts
목적: 공통 탐색과 자기소개 및 프로젝트 검색 도구의 표시 언어를 관리함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import translations from "../data/portfolio-translations.json";
export const languages = ["ko","en","ja","zh-CN","de","es"];
export const dictionary = new Map(translations.map(row => [row[0], row]));
const picker = document.querySelector<HTMLSelectElement>(".language select");
let index = 0;
export const translate = (key: string) => dictionary.get(key)?.[index] ?? key;
if (picker) {
  const label = picker.parentElement!;
  const originals = new Map<Text,string>();
  const selectors = "[data-i18n],.descriptions .intro,#site-nav a,.contact-link,.project-header .back,.editions button,.greeting,.profile-tags span,.profile-intro,.bio p,.journal-ref,.profile-links a,.primary,.work-head a,.index-copy p,.index-copy .kicker,.filters button,.find-tools option,#reset,#result-count,.notes h3,.notes h2 + p,.contact-main p,[data-copy-email],.end a";
  for (const element of document.querySelectorAll(selectors)) {
    for (const child of element.childNodes) {
      if (child instanceof Text && dictionary.has(child.data.trim())) originals.set(child,child.data);
    }
  }
  const quickLabels = [...document.querySelectorAll(".quick-menu, .quick-menu [aria-label], .status-avatar, .namecard [aria-label]")]
    .map(el => [el, el.getAttribute("aria-label")!] as const);
  const names = Array.from(picker.options, option => option.text);
  function apply(code: string) {
    index = Math.max(0, languages.indexOf(code));
    const lang = languages[index];
    const caption = label.querySelector("span")!;
    caption.textContent = names[index];
    caption.lang = lang;
    label.dataset.short = lang.slice(0,2).toUpperCase();
    for (const [node, source] of originals) {
      node.data = source.replace(source.trim(), translate(source.trim()));
      node.parentElement!.lang = lang;
    }
    for (const [el, key] of quickLabels) el.setAttribute("aria-label", translate(key));
    document.documentElement.dataset.language = lang;
    document.dispatchEvent(new Event("portfolio-language"));
    const search = document.querySelector<HTMLInputElement>(".find-tools input");
    if (search) search.placeholder = translate("프로젝트, 기술, 기관 검색");
    const field = document.querySelector<HTMLElement>(".filters [aria-pressed=true]");
    const count = document.querySelector("#result-count span");
    if (count && field) count.textContent = translate(field.dataset.role!);
    const motion = document.querySelector(".gallery-motion");
    if (motion) motion.querySelector("span")!.textContent = translate(motion.getAttribute("aria-pressed")==="true" ? "모션 재생" : "모션 멈춤");
  }
  try { apply(localStorage.getItem("shiwoo-language") || "ko"); } catch { apply("ko"); }
  picker.value = languages[index];
  label.hidden = false;
  picker.addEventListener("change", () => {
    apply(picker.value);
    try { localStorage.setItem("shiwoo-language",picker.value); } catch { /* 현재 문서에 적용함 */ }
  });
}
