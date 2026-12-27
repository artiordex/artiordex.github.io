/*
파일명: examples.spec.ts
경로: tests/examples.spec.ts
목적: 일곱 프로젝트 체험 예시의 조작 결과를 검증함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { expect, test } from "@playwright/test";

test.describe("프로젝트 체험 예시", () => {
  test("local-vllm에서 같은 문단을 한 번만 인용함", async ({ page }) => {
    await page.goto("/projects/local-vllm/");

    const demo = page.locator(".demo");
    await expect(demo).toBeVisible();
    await expect(demo.locator("#citation-result")).toHaveText("문단 B를 두 번 인용해 총 7개입니다.");
    await demo.getByRole("checkbox", { name: "같은 문단 묶기" }).check();
    await expect(demo.locator(".repeat")).toBeHidden();
    await expect(demo.locator("#citation-result")).toHaveText("같은 문단 B를 한 번만 인용해 총 6개입니다.");
  });

  test("Kinsight에서 방문자 수가 다른 두 화면의 비율을 맞춤", async ({ page }) => {
    await page.goto("/projects/insight/");

    const signup = page.getByLabel("B 화면 가입자 수");
    await signup.evaluate((node) => {
      const range = node as HTMLInputElement;
      range.value = "50";
      range.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(page.locator("#signup-count")).toHaveText("50명");
    await expect(page.locator("#signup-label")).toHaveText("50 / 500명");
    await expect(page.locator("#rate-result")).toHaveText("두 화면의 가입률이 10%로 같습니다.");
  });

  test("ConnectWon에서 기존 예약과 겹치지 않는 두 시간을 찾음", async ({ page }) => {
    await page.goto("/projects/connectwon/");

    const booking = page.getByLabel("이용 시간");
    await expect(page.locator("#availability")).toHaveText("14시부터 15시까지 기존 예약과 겹칩니다.");
    await booking.press("End");
    await expect(page.locator("#time-window")).toHaveText("15시 – 17시");
    await expect(page.locator("#availability")).toHaveText("두 시간 모두 비어 있어 예약할 수 있습니다.");
  });

  test("ARTIORDEX에서 중복과 비교 주제의 관련 글을 표시함", async ({ page }) => {
    await page.goto("/projects/ars-archive/");

    const reading = page.getByLabel("어떤 점이 궁금한가요?");
    await reading.selectOption("count");
    await expect(page.locator("#reading-result")).toHaveText("인용과 예약에서 중복을 확인하는 두 기록입니다.");
    await expect(page.locator(".example-list li:visible")).toHaveCount(2);
    await expect(page.locator(".example-list li:visible").nth(0)).toContainText("local-vllm");
    await expect(page.locator(".example-list li:visible").nth(1)).toContainText("ConnectWon");
  });

  test("KMCP에서 고른 자료가 내부 연결 경로에 표시됨", async ({ page }) => {
    await page.goto("/projects/kmcp/");

    await page.getByLabel("연결 예시 · 어떤 자료가 필요한가요?").selectOption("나라장터");
    await expect(page.locator("#route")).toHaveText("AI 클라이언트 → KMCP → 나라장터");
  });

  test("등록 목록 밖의 데이터맵은 카드와 상세 빌드에서 제외함", async ({ page }) => {
    await page.goto("/projects/");
    const names = await page.locator(".listing h2").allTextContents();
    expect(names.every(name => /^[A-Za-z0-9 .-]+$/.test(name.trim()))).toBe(true);
    await expect(page.locator(".listing")).not.toContainText([/데이터맵/]);
    expect((await page.request.get("/projects/kmap/")).status()).toBe(404);
  });

  test("AgapeCare에서 읽는 사람에 따라 안내를 바꿈", async ({ page }) => {
    await page.goto("/projects/agape-care/");

    const reader = page.getByLabel("안내를 읽는 사람");
    await reader.selectOption("family");
    await expect(page.locator("#notice")).toHaveText("오늘의 소식 · 오늘은 온실에서 바질 모종을 심고 직접 화분에 이름표를 달았습니다.");
    await reader.selectOption("public");
    await expect(page.locator("#notice")).toHaveText("프로그램 소개 · 매주 수요일 오후 2시, 함께 식물을 심고 가꾸는 시간입니다.");
  });

  test("vector-engine에서 180도 기준과 가장 가까운 벡터를 표시함", async ({ page }) => {
    await page.goto("/projects/vector-engine/");

    const angle = page.getByLabel("방향 비교 예시");
    await angle.evaluate((node) => {
      const range = node as HTMLInputElement;
      range.value = "180";
      range.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(page.locator("#degrees")).toHaveText("180°");
    await expect(page.locator("#ranking")).toHaveText(/^왼쪽\s+·\s+0\.00/);
  });
});
