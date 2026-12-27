/*
파일명: editor.ts
경로: src/scripts/animations/hero/editor.ts
목적: 다섯 출처에서 새 항목을 모아 월요일 보고서로 발행하는 코드를 피벗 화면에 표시함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { at, mix, query, show, span, transform } from "./motion";

const svg = "http://www.w3.org/2000/svg";
const source = [
  "import {",
  "  collect, diff, publish,",
  '} from "./report";',
  "const sources = [",
  "  sourceA, sourceB, sourceC,",
  "  sourceD, sourceE,",
  "] as const;",
  "const rows = await collect(",
  "  sources,",
  ");",
  "const old = await last();",
  "const newItems = diff(",
  "  rows, old,",
  ");",
  "await publish(",
  '  newItems, "Monday 09:00",',
  ");",
].join("\n");
const tokenColor = (token: string) => {
  if (/^(import|from|as|await|return)$/.test(token)) return "#d299e2";
  if (/^(const|number)$/.test(token)) return "#73bafa";
  if (/^(collect|diff|publish|last)$/.test(token)) return "#e8dda1";
  if (/^\d+$/.test(token)) return "#b0d499";
  if (/^\w+$/.test(token)) return "#9cdcfe";
  return "#e2e2e2";
};

// 주간 자동화의 입력, 변경 항목 비교와 발행 순서를 원근 화면에 표시함
function sourceRows() {
  const lines = source.split(/\r?\n/);
  return lines.flatMap((code, index) => {
    const wrapped = code
      .replace(/\((.+)\) \{$/, (_, params: string) => "(\n  " + params.split(", ").join(",\n  ") + "\n) {")
      .replace(" * (", " *\n    (")
      .replace(" = span", " =\n    span");
    let from = 0;
    return wrapped.split("\n").map((part, i) => {
      const text = part.trimStart();
      const column = code.indexOf(text, from) + 1;
      from = column - 1 + text.length;
      return { number: index + 1, column, indent: part.length - text.length, text, start: i === 0 };
    });
  });
}

export function createEditor(hero: HTMLElement) {
  const get = query(hero);
  const panel = get("#source-lines");
  const cursor = get("#editor-caret");
  const line = get("#editor-line");
  const status = get("#editor-status");
  const close = get("#editor-close");
  const changed = get("#editor-modified");
  const rows = sourceRows();
  const cell = 8.22;
  // 화면의 좌우 높이가 다르므로 코드와 행 강조, 커서에 동일한 투영을 적용함
  const rendered = rows.map((row, index) => {
    const y = mix(217, 579, index / (rows.length - 1));
    const slope = mix(-0.101, 0.069, index / (rows.length - 1));
    const project = `matrix(1 ${slope} 0 1 0 ${y - 1036 * slope})`;
    const group = document.createElementNS(svg, "g");
    transform(group, project);
    if (row.start) {
      const label = document.createElementNS(svg, "text");
      label.setAttribute("x", "1100");
      label.setAttribute("text-anchor", "end");
      label.setAttribute("fill", "#878c99");
      label.textContent = String(row.number);
      group.append(label);
    }
    if (row.indent) {
      const guide = document.createElementNS(svg, "path");
      guide.setAttribute("d", "M1112 -14V5");
      guide.setAttribute("stroke", "#41434d");
      group.append(guide);
    }
    const code = document.createElementNS(svg, "text");
    const x = 1111 + row.indent * cell;
    code.setAttribute("x", String(x));
    group.append(code);
    let offset = 0;
    const tokens = (row.text.match(/\w+|\s+|[^\w\s]/g) ?? []).map((text) => {
      const el = document.createElementNS(svg, "tspan");
      el.setAttribute("fill", tokenColor(text));
      el.textContent = text;
      code.append(el);
      const start = offset;
      offset += text.length;
      return { el, text, start };
    });
    panel.append(group);
    return { ...row, x, tokens, project, group };
  });
  const lines = rendered.slice(-3);
  const size = lines.reduce((total, row) => total + row.text.length, 0);
  let last = -1;
  return (time: number) => {
    const written = Math.floor(size * span(time, 60, 1340));
    if (last === written) return;
    last = written;
    let remaining = written;
    for (const row of lines) {
      const length = Math.min(row.text.length, Math.max(remaining, 0));
      show(row.group, remaining >= 0 ? 1 : 0);
      for (const { el, text, start } of row.tokens) {
        const next = text.slice(0, Math.max(length - start, 0));
        if (el.textContent !== next) el.textContent = next;
      }
      if (remaining >= 0) {
        transform(cursor, row.project + at(row.x + length * cell, 0));
        transform(line, row.project);
        status.textContent = `Ln ${row.number}, Col ${row.column + length}`;
      }
      remaining -= row.text.length;
    }
    const saved = written === size;
    show(changed, saved ? 0 : 1);
    show(close, saved ? 1 : 0);
  };
}
