/*
파일명: reader.ts
경로: src/scripts/reader.ts
목적: 현재 위치와 필터를 유지하며 대표 작업의 본문과 체험을 표시함
작성자: AI전략팀
작성일: 2026-12-26
수정일: 2026-12-27
*/
import { setupExamples } from "./examples";

const readerElement = document.querySelector<HTMLDialogElement>(".case-reader");
const titleElement = readerElement?.querySelector<HTMLElement>("#reader-title");
const bodyElement = readerElement?.querySelector<HTMLElement>(".reader-body");
const headElement = readerElement?.querySelector<HTMLElement>(".reader-head");
const closeButtonElement = readerElement?.querySelector<HTMLButtonElement>(".reader-close");

if (readerElement && typeof readerElement.showModal === "function" && titleElement && bodyElement && headElement && closeButtonElement) {
  initializeReader(readerElement, titleElement, bodyElement, headElement, closeButtonElement);
}

function initializeReader(
  reader: HTMLDialogElement,
  title: HTMLElement,
  body: HTMLElement,
  head: HTMLElement,
  closeButton: HTMLButtonElement,
) {
    const historyNamespace = "artiordexReader";
    const cases = new Map<string, HTMLTemplateElement>();
    for (const template of document.querySelectorAll<HTMLTemplateElement>("template[data-case]")) {
      const match = template.dataset.case?.match(/^\/projects\/([^/]+)\/?$/);
      if (match) cases.set(match[1], template);
    }

    const permalink = document.createElement("a");
    permalink.className = "reader-permalink";
    permalink.dataset.readerDirect = "";
    permalink.textContent = "상세 페이지";
    head.insertBefore(permalink, closeButton);

    type SavedControl = { value: string; checked?: boolean };
    const exampleState = new Map<string, Map<string, SavedControl>>();
    const caseScroll = new Map<string, number>();
    let currentCase: string | null = null;
    let returnFocus: HTMLElement | null = null;
    let returnScrollY = 0;
    let closingByControl = false;

    function slugFromPath(pathname: string) {
      return pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1] ?? null;
    }

    function readerState(state: unknown): Record<string, unknown> | null {
      if (!state || typeof state !== "object" || Array.isArray(state)) return null;
      const value = (state as Record<string, unknown>)[historyNamespace];
      return value && typeof value === "object" && !Array.isArray(value)
        ? value as Record<string, unknown>
        : null;
    }

    function stateWithCase(slug: string) {
      const existing = history.state;
      const next = existing && typeof existing === "object" && !Array.isArray(existing)
        ? { ...existing as Record<string, unknown> }
        : {};
      if (existing !== null && existing !== undefined && (typeof existing !== "object" || Array.isArray(existing))) {
        next.artiordexPreviousHistoryState = existing;
      }
      next[historyNamespace] = { ...readerState(existing), case: slug };
      return next;
    }

    function stateWithoutReader(state: unknown) {
      if (!state || typeof state !== "object" || Array.isArray(state)) return state;
      const next = { ...state as Record<string, unknown> };
      delete next[historyNamespace];
      return next;
    }

    function urlWithCase(slug: string) {
      const url = new URL(location.href);
      url.searchParams.set("case", slug);
      return url;
    }

    function urlWithoutCase() {
      const url = new URL(location.href);
      url.searchParams.delete("case");
      return url;
    }

    function isRendered(element: HTMLElement) {
      if (!element.isConnected || element.closest("[hidden], [inert], [aria-hidden='true'], details:not([open])")) return false;
      if (element.getClientRects().length === 0) return false;
      const style = getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    }

    function findTrigger(slug: string) {
      const template = cases.get(slug);
      const path = template?.dataset.case;
      if (!path) return null;
      const matches = [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
        .filter(link => link !== permalink && !link.closest(".case-reader") &&
          link.origin === location.origin && link.pathname === path);
      const rendered = matches.filter(isRendered);
      const primary = rendered.find(link => link.classList.contains("project-link"));
      if (primary) return primary;
      if (rendered[0]) return rendered[0];

      const selectedFilter = document.querySelector<HTMLButtonElement>(".filters button[aria-pressed='true']");
      if (selectedFilter && isRendered(selectedFilter)) return selectedFilter;
      return matches[0] ?? null;
    }

    function captureExampleState(slug: string) {
      const state = new Map<string, SavedControl>();
      for (const control of body.querySelectorAll<HTMLInputElement | HTMLSelectElement>(".demo input[id], .demo select[id]")) {
        if (control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio")) {
          state.set(control.id, { value: control.value, checked: control.checked });
        } else {
          state.set(control.id, { value: control.value });
        }
      }
      exampleState.set(slug, state);
    }

    function restoreExampleState(slug: string, fragment: DocumentFragment) {
      const state = exampleState.get(slug);
      if (!state) return;
      for (const control of fragment.querySelectorAll<HTMLInputElement | HTMLSelectElement>(".demo input[id], .demo select[id]")) {
        const saved = state.get(control.id);
        if (!saved) continue;
        if (control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio")) {
          control.checked = saved.checked ?? false;
        } else {
          control.value = saved.value;
        }
      }
    }

    function openCase(slug: string, trigger: HTMLElement | null = null, restoreCaseScroll = false) {
      const template = cases.get(slug);
      if (!template) return false;
      if (currentCase && currentCase !== slug) {
        captureExampleState(currentCase);
        caseScroll.set(currentCase, reader.scrollTop);
      }
      if (!reader.open) {
        returnFocus = trigger ?? findTrigger(slug);
        returnScrollY = window.scrollY;
      }

      const fragment = template.content.cloneNode(true) as DocumentFragment;
      restoreExampleState(slug, fragment);
      title.textContent = template.dataset.title ?? slug;
      permalink.href = template.dataset.case ?? `/projects/${slug}/`;
      body.replaceChildren(fragment);
      const demo = body.querySelector<HTMLElement>(".demo");
      if (demo) demo.hidden = false;
      setupExamples(body);
      currentCase = slug;

      if (!reader.open) {
        try {
          reader.showModal();
        } catch {
          location.assign(template.dataset.case ?? `/projects/${slug}/`);
          return false;
        }
      }
      document.documentElement.classList.add("reader-open");
      reader.scrollTop = restoreCaseScroll ? caseScroll.get(slug) ?? 0 : 0;
      title.focus({ preventScroll: true });
      return true;
    }

    function restorePagePosition() {
      const target = returnFocus;
      if (target && isRendered(target) && !target.matches(":disabled")) {
        target.focus({ preventScroll: true });
        window.scrollTo({ top: returnScrollY, behavior: "instant" });
        const rect = target.getBoundingClientRect();
        if (isRendered(target)) {
          const rootPadding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          const stickyHeader = document.querySelector<HTMLElement>(".site-header");
          let stickyBottom = 0;
          if (stickyHeader) {
            const headerRect = stickyHeader.getBoundingClientRect();
            const position = getComputedStyle(stickyHeader).position;
            if ((position === "sticky" || position === "fixed") && headerRect.top <= 0 && headerRect.bottom > 0) {
              stickyBottom = headerRect.bottom;
            }
          }
          const topInset = Math.max(rootPadding, stickyBottom) + 8;
          const bottomInset = window.innerHeight - 8;
          const nextTop = rect.top < topInset
            ? window.scrollY + rect.top - topInset
            : rect.bottom > bottomInset
              ? window.scrollY + rect.bottom - bottomInset
              : null;
          if (nextTop !== null) window.scrollTo({ top: Math.max(0, nextTop), behavior: "instant" });
        }
      } else {
        window.scrollTo({ top: returnScrollY, behavior: "instant" });
      }
      returnFocus = null;
    }

    function closeWithoutHistory() {
      closingByControl = false;
      if (reader.open) reader.close();
    }

    function removeCaseAndClose(state: unknown) {
      const url = urlWithoutCase();
      try {
        history.replaceState(stateWithoutReader(state), "", url.href);
      } catch {
        // 주소를 갱신할 수 없는 환경에서도 대화 상자는 닫음
      }
      closeWithoutHistory();
    }

    function requestClose() {
      if (!reader.open || closingByControl) return;
      if (currentCase) {
        captureExampleState(currentCase);
        caseScroll.set(currentCase, reader.scrollTop);
      }
      const marker = readerState(history.state)?.case;
      if (typeof marker === "string" && marker === currentCase) {
        closingByControl = true;
        try {
          history.back();
        } catch {
          removeCaseAndClose(history.state);
        }
        return;
      }

      removeCaseAndClose(history.state);
    }

    document.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.dataset.readerDirect !== undefined || link.hasAttribute("download") ||
          (link.target && link.target.toLowerCase() !== "_self")) return;
      if (link.origin !== location.origin) return;
      const slug = slugFromPath(link.pathname);
      if (!slug || !cases.has(slug)) return;

      const activeSlug = new URL(location.href).searchParams.get("case");
      if (reader.open && currentCase === slug && activeSlug === slug) {
        event.preventDefault();
        return;
      }
      try {
        history.pushState(stateWithCase(slug), "", urlWithCase(slug).href);
      } catch {
        // 링크 기본 동작이 상세 페이지로 이동함
        return;
      }
      event.preventDefault();
      closingByControl = false;
      openCase(slug, link);
    });

    closeButton.addEventListener("click", requestClose);
    reader.addEventListener("cancel", event => {
      event.preventDefault();
      requestClose();
    });
    reader.addEventListener("click", event => {
      if (event.target !== reader) return;
      const rect = reader.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) requestClose();
    });
    reader.addEventListener("close", () => {
      // 닫기 이벤트가 대기하는 동안 새 사례가 열리면 새 본문을 보존함
      if (reader.open) return;
      document.documentElement.classList.remove("reader-open");
      body.replaceChildren();
      currentCase = null;
      restorePagePosition();
    });

    window.addEventListener("popstate", event => {
      if (currentCase) {
        captureExampleState(currentCase);
        caseScroll.set(currentCase, reader.scrollTop);
      }
      const url = new URL(location.href);
      const slug = url.searchParams.get("case");
      const marker = readerState(event.state)?.case;

      if (closingByControl) {
        if (typeof marker === "string" && marker === slug && cases.has(marker)) {
          try {
            history.back();
          } catch {
            removeCaseAndClose(event.state);
          }
          return;
        }
        removeCaseAndClose(event.state);
        return;
      }

      if (slug && cases.has(slug)) {
        openCase(slug, null, true);
      } else if (reader.open) {
        closeWithoutHistory();
      }
    });

    function openInitialCase() {
      if (reader.open || currentCase) return;
      const initialCase = new URL(location.href).searchParams.get("case");
      if (initialCase && cases.has(initialCase)) openCase(initialCase, findTrigger(initialCase));
    }

    function afterPageNavigation() {
      requestAnimationFrame(() => requestAnimationFrame(openInitialCase));
    }

    if (document.readyState === "complete") afterPageNavigation();
    else window.addEventListener("load", afterPageNavigation, { once: true });
}
