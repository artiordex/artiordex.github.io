/*
파일명: journal.ts
경로: src/scripts/journal.ts
목적: 기록의 본문 주소를 직접 열고 검색 조건이 섞이지 않은 공개 글 주소를 복사함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { bindCopy } from "./clipboard";

const notes = document.querySelectorAll<HTMLElement>('.note-list details > p[id^="note-"]');

function openLinkedNote() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches('.note-list details > p[id^="note-"]')) return;
  target.closest("details")!.open = true;
}

for (const note of notes) {
  const entry = note.closest("details")!;
  const path = location.pathname === "/inside/" ? "/inside/" : "/";
  const address = new URL(path + "#" + note.id, location.origin).href;
  const actions = document.createElement("div");
  actions.className = "note-actions";
  const related = entry.querySelector(".journal-ref");
  if (related) actions.append(related);
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = "글 주소 복사";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  actions.append(copy, status);
  entry.append(actions);
  bindCopy(copy, address, copied => {
    if (copied) {
      status.textContent = "복사했습니다.";
      actions.querySelector("input")?.remove();
    } else {
      status.textContent = "주소를 직접 복사해 주세요.";
      const field = actions.querySelector("input") ?? document.createElement("input");
      field.type = "text";
      field.readOnly = true;
      field.setAttribute("aria-label", "이 글의 주소");
      field.value = address;
      actions.append(field);
      if (document.activeElement === copy) field.select();
    }
  });
}

openLinkedNote();
window.addEventListener("hashchange", openLinkedNote);
