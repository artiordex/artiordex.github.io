/*
파일명: clipboard.ts
경로: src/scripts/clipboard.ts
목적: 이메일과 글 주소 복사 요청이 겹쳐도 마지막 동작에만 결과를 알림
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
let latest = 0;

export function bindCopy(button: HTMLButtonElement, text: string, finish: (copied: boolean) => void) {
  button.addEventListener("click", async () => {
    const request = ++latest;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // 보안 컨텍스트나 권한이 없으면 현재 화면에서 주소를 직접 선택할 수 있게 함
    }
    if (request === latest && button.isConnected) finish(copied);
  });
}
