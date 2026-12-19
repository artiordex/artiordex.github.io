/*
=============================================================================
파일명: modal.ts
경로: src/scripts/components/modal.ts
목적: 프로젝트 상세 정보 표시와 닫기 동작을 관리함
작성자: AI전략팀
작성일: 2025-12-12
수정일: 2026-12-20
=============================================================================
*/

import type { BaseProject } from "@/scripts/data.types";

const MODAL_ACTIVE_CLASS = "active";

let modalEl: HTMLElement | null = null;
let overlayEl: HTMLElement | null = null;
let closeBtn: HTMLElement | null = null;

/**
 * 모달 내부 요소 캐싱
 */
function cacheModalElements(): void {
  modalEl = document.getElementById("modal");
  overlayEl = document.getElementById("modal-overlay");
  closeBtn = document.getElementById("modal-close");

  if (!modalEl || !overlayEl) {
    console.warn("상세 창 요소가 없음");
  }
}

/**
 * 공통 프로젝트 정보로 상세 창을 열며 대상 요소가 없으면 건너뜀
 */
export function openModal(project: BaseProject): void {
  if (!modalEl) cacheModalElements();
  if (!modalEl) return;

  // 각 요소 찾기
  const modalTitle = document.getElementById("modal-title");
  const modalDescription = document.getElementById("modal-description");
  const modalImage = document.getElementById("modal-image") as HTMLImageElement | null;
  const modalFeatures = document.getElementById("modal-features");
  const modalTechstack = document.getElementById("modal-techstack");

  // 값 삽입
  if (modalTitle) modalTitle.textContent = project.title;
  if (modalDescription) modalDescription.textContent = project.description ?? "";
  if (modalImage) {
    modalImage.src = project.modalImage || project.thumbnail;
    modalImage.alt = project.title;
  }
  modalFeatures?.replaceChildren(...(project.features ?? []).map((feature) => {
    const item = document.createElement("li");
    item.textContent = feature;
    return item;
  }));
  modalTechstack?.replaceChildren(...(project.techStack ?? []).map((name) => {
    const tag = document.createElement("span");
    tag.className = "modal-tech-tag";
    tag.textContent = name;
    return tag;
  }));

  // 보여주기
  modalEl.classList.add(MODAL_ACTIVE_CLASS);
  overlayEl?.classList.add(MODAL_ACTIVE_CLASS);
  document.body.style.overflow = "hidden";
}

/**
 * 상세 창을 닫고 문서 스크롤을 복원함
 */
export function closeModal(): void {
  modalEl?.classList.remove(MODAL_ACTIVE_CLASS);
  overlayEl?.classList.remove(MODAL_ACTIVE_CLASS);
  document.body.style.overflow = "";
}

/**
 * 초기 이벤트 바인딩
 */
function bindModalEvents(): void {
  // ESC 닫기
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  // 오버레이 클릭 닫기
  overlayEl?.addEventListener("click", () => closeModal());

  // 닫기 버튼
  closeBtn?.addEventListener("click", () => closeModal());
}

/**
 * DOM 로딩 후 자동 초기화
 */
document.addEventListener("DOMContentLoaded", () => {
  cacheModalElements();
  bindModalEvents();
});

export default {
  openModal,
  closeModal,
};
