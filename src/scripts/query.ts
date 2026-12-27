/*
파일명: query.ts
경로: src/scripts/query.ts
목적: 검색과 분야 선택이 서로의 주소 및 읽기 창의 방문 기록을 덮어쓰지 않게 함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
export function replaceFilters(values: Record<string, string>) {
  const url = new URL(location.href);
  let changed = false;
  for (const [key, value] of Object.entries(values)) {
    const current = url.searchParams.getAll(key);
    if (value ? current.length === 1 && current[0] === value : !current.length) continue;
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    changed = true;
  }
  if (!changed) return;
  try {
    history.replaceState(history.state, "", url);
  } catch {
    // 미리보기 프레임이나 빠른 입력으로 기록 갱신이 제한돼도 현재 화면은 동작해야 함
  }
}
