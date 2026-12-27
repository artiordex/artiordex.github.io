/*
파일명: gallery.mjs
경로: scripts/gallery.mjs
목적: 같은 원본에서 홈과 작업 모음 카드, 스크립트가 없는 환경의 정적 표지를 생성함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
import cards from "../src/data/gallery.json" with { type: "json" };
import { cardArt } from "./card-art.mjs";

const fields = new Map([["디자인", "design"], ["컨설팅", "consulting"], ["개발", "development"]]);
const palettes = [
  ["#14213d", "#fff9ec", "#fca311", "#465775"],
  ["#fca311", "#14213d", "#fff9ec", "#ffd285"],
  ["#f7f3e9", "#14213d", "#fca311", "#ced4de"],
  ["#e5e5e5", "#14213d", "#fca311", "#b8c6d8"],
];
const rhythm = [2, 0, 1, 3, 0, 2, 1, 0, 2, 1, 0, 3, 2, 0, 1, 3, 0, 2, 1, 0];
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const frame = 'viewBox="0 0 640 358" fill="var(--ink-art)"';
const path = slug => `/images/cards/${slug}.svg`;

export function buildGallery(projects) {
  const details = new Set(projects.map(([slug]) => slug));
  const known = new Set();
  const stills = new Map();
  const designs = cards.map(({ slug, name, roles, topic, keywords, description, url, note }, index) => {
    const tags = roles.split(" ").map(role => fields.get(role));
    if (!/^[a-z0-9-]+$/.test(slug) || known.has(slug) || tags.includes(undefined) ||
        !name || !/^[A-Za-z0-9][A-Za-z0-9 .-]*$/.test(name) || !description || !topic || (!!url === !!note) || (url && !/^(?:https:\/\/|\/(?!\/))/.test(url))) {
      throw new Error("잘못된 프로젝트 정보 " + slug);
    }
    known.add(slug);
    let cover;
    if (details.delete(slug)) {
      if (url !== `/projects/${slug}/`) throw new Error("상세 주소 불일치 " + slug);
      cover = `<img data-art src="/images/${slug}.svg" alt="">`;
    } else {
      const art = cardArt(slug);
      if (!art) throw new Error("표지 누락 " + slug);
      const palette = rhythm[index % rhythm.length];
      const [base, ink, pop, soft] = palettes[palette];
      const style = `--base-art:${base};--ink-art:${ink};--pop-art:${pop};--soft-art:${soft}`;
      stills.set(path(slug), `<svg xmlns="http://www.w3.org/2000/svg" ${frame} style="${style}">${art}</svg>`);
      cover = `<svg class="art tone-${palette}" aria-hidden="true" ${frame} data-drawing="${slug}"></svg>`;
    }
    const attrs = `class="project listing" data-fields="${tags.join(" ")}" data-topic="${escape(topic)}" data-keys="${escape(keywords)}"`;
    const extra = url?.startsWith("https:") ? ' target="_blank" rel="noopener noreferrer"' : "";
    return heading => {
      const face = `<span class="cover">${cover}</span><${heading}>${escape(name)}<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg></${heading}><span class="description">${escape(description)}</span>`;
      if (url) return `<article ${attrs}><a class="project-link" href="${escape(url)}"${extra}>${face}</a></article>`;
      return `<details ${attrs}><summary class="project-link">${face}</summary><p>${escape(note)}</p></details>`;
    };
  });
  if (details.size) throw new Error("목록에서 누락된 상세 페이지 " + [...details].join(", "));
  const styles = palettes.map(([base, ink, pop, soft], i) =>
    `.tone-${i}{--base-art:${base};--ink-art:${ink};--pop-art:${pop};--soft-art:${soft}}`).join("");
  // 스크립트가 실패하면 각 카드의 정적 SVG를 그대로 사용함
  const fallback = [...stills.keys()].map(url => {
    const slug = url.split("/").pop().slice(0, -4);
    return `[data-drawing="${slug}"]{--still:url(${url})}`;
  }).join("");
  return {
    stills, css: styles + fallback,
    render(html, standalone) {
      if (!html.includes("<!-- gallery-cards -->")) return html;
      return html
        .replace("<!-- gallery-count -->", String(designs.length))
        .replace("<!-- gallery-cards -->", () => designs.map(card => card(standalone ? "h2" : "h3")).join("\n"));
    },
  };
}
