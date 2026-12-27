/*
파일명: archive.ts
경로: src/scripts/archive.ts
목적: 홈과 모아보기에서 공통 분야·주제·기관 검색과 방문 기록을 관리함
작성자: AI전략팀
작성일: 2026-12-25
수정일: 2026-12-28
*/
import "./theme";
import { translate } from "./language";
import { replaceFilters } from "./query";
import { setupGallery } from "./animations/gallery";

const panel = document.querySelector<HTMLElement>("#archive")!;
const controls = panel.querySelector<HTMLElement>(".index-controls")!;
const select = controls.querySelector("select")!;
const input = controls.querySelector("input")!;
const picks = [...controls.querySelectorAll<HTMLButtonElement>("[data-role]")];
const counter = panel.querySelector<HTMLElement>(".total strong")!;
const label = panel.querySelector<HTMLElement>("#result-count span")!;
const reset = panel.querySelector<HTMLButtonElement>("#reset")!;
const empty = panel.querySelector<HTMLElement>("#empty")!;
const archiveLink = document.querySelector<HTMLAnchorElement>("[data-archive-link]");
const fold = (text: string) => text.normalize("NFKC").toLowerCase();
const items = [...panel.querySelectorAll<HTMLElement>(".listing")].map(row => ({
  row,
  keys: fold([row.dataset.keys, row.dataset.topic, row.textContent].join(" ")),
  fields: row.dataset.fields!.split(" "),
}));
let active = picks[0];

function update(restore = false) {
  const q = input.value.trim();
  const words = fold(q).split(/\s+/).filter(Boolean);
  const field = active === picks[0] ? "" : active.dataset.filter!;
  const role = field ? active.dataset.role! : "";
  let visible = 0;
  for (const button of picks) button.setAttribute("aria-pressed", String(button === active));
  for (const { row, keys, fields } of items) {
    row.hidden = !!((field && !fields.includes(field)) ||
      (select.value && select.value !== row.dataset.topic) || !words.every(word => keys.includes(word)));
    if (!row.hidden) visible++;
    else if (row instanceof HTMLDetailsElement) row.open = false;
  }
  label.textContent = translate(active.dataset.role!);
  counter.textContent = String(visible);
  empty.hidden = visible > 0;
  reset.hidden = !field && !select.value && !q;
  const filters = { role, topic: select.value, q };
  if (archiveLink) {
    const url = new URL("/projects/", location.origin);
    for (const [key, value] of Object.entries(filters)) if (value) url.searchParams.set(key, value);
    archiveLink.href = url.href;
  }
  if (!restore) {
    replaceFilters(archiveLink ? { field, role: "", topic: select.value, q } : filters);
    panel.dispatchEvent(new Event("gallerychange"));
  }
}

function restore() {
  const params = new URLSearchParams(location.search);
  input.value = (params.get("q") ?? "").slice(0, input.maxLength);
  select.value = params.get("topic") ?? "";
  if (!select.value) select.selectedIndex = 0;
  // 이전에 공유한 홈의 role 주소와 모아보기의 독립적인 field 값을 유지함
  active = (archiveLink && picks.find(b => b.dataset.filter === params.get("field"))) ||
    picks.find(b => b.dataset.role === params.get("role")) || picks[0];
  update(true);
}

function clear(field = "all") {
  input.value = "";
  select.selectedIndex = 0;
  active = picks.find(b => b.dataset.filter === field) ?? picks[0];
  for (const { row } of items) if (row instanceof HTMLDetailsElement) row.open = false;
  update();
}

for (const button of picks) {
  button.addEventListener("click", () => {
    active = button;
    update();
  });
}
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href="#work"]')) {
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    clear(link.dataset.field);
  });
}
input.addEventListener("input", event => {
  if (event instanceof InputEvent && event.isComposing) return;
  update();
});
input.addEventListener("compositionend", () => update());
select.addEventListener("change", () => update());
reset.addEventListener("click", () => {
  clear();
  input.focus({ preventScroll: true });
});
window.addEventListener("popstate", restore);
window.addEventListener("pageshow", event => { if (event.persisted) restore(); });
controls.hidden = false;
restore();
setupGallery(panel, [...panel.querySelectorAll<HTMLElement>(".project")]);
