/*
파일명: journeys.spec.ts
경로: tests/journeys.spec.ts
목적: 포트폴리오 탐색과 독립 페이지의 핵심 여정을 회귀 검증함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { expect, test, type Page } from "@playwright/test";

async function fieldProjectCount(page: Page, field: string) {
  return page.locator(".project.listing").evaluateAll((projects, activeField) =>
    projects.filter(project => activeField === "all" ||
      (project as HTMLElement).dataset.fields?.split(/\s+/).includes(activeField)).length,
  field);
}

test.describe("홈 프로젝트 탐색", () => {
  test("직무 필터를 주소에서 복원하고 새로고침 뒤에도 유지함", async ({ page }) => {
    await page.goto("/");

    const filters = page.locator(".filters");
    const cards = page.locator(".project.listing:not([hidden])");
    const total = await fieldProjectCount(page, "all");
    const designCount = await fieldProjectCount(page, "design");
    const developmentCount = await fieldProjectCount(page, "development");
    await expect(filters).toBeVisible();
    await expect(cards).toHaveCount(total);

    await filters.locator('[data-filter="design"]').click();
    await expect(filters.locator('[data-filter="design"]')).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(designCount);
    expect(new URL(page.url()).searchParams.get("field")).toBe("design");

    await page.reload();
    await expect(filters.locator('[data-filter="design"]')).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(designCount);

    await filters.locator('[data-filter="development"]').click();
    await expect(cards).toHaveCount(developmentCount);
    expect(new URL(page.url()).searchParams.get("field")).toBe("development");
  });

  test("필터 상태와 결과 안내를 유지하며 리더를 열고 닫음", async ({ page }) => {
    await page.goto("/");

    const filters = page.locator(".filters");
    const status = page.locator("#result-count");
    const insight = page.locator('.project-link[href="/projects/insight/"]');
    const consultingCount = await fieldProjectCount(page, "consulting");
    await filters.locator('[data-filter="consulting"]').click();
    await expect(filters.locator('[data-filter="consulting"]')).toHaveAttribute("aria-pressed", "true");
    await expect(status).toHaveText(`컨설팅 프로젝트 ${consultingCount}개`);
    await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(consultingCount);

    await insight.focus();
    await page.keyboard.press("Enter");
    const reader = page.locator(".case-reader");
    await expect(reader).toBeVisible();
    await expect(reader.locator("#reader-title")).toHaveText("Kinsight");
    await expect(reader.locator("#reader-title")).toBeFocused();
    expect(new URL(page.url()).searchParams.get("field")).toBe("consulting");
    expect(new URL(page.url()).searchParams.get("case")).toBe("insight");

    await reader.getByLabel("B 화면 가입자 수").evaluate((node) => {
      const range = node as HTMLInputElement;
      range.value = "50";
      range.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(reader.locator("#rate-result")).toHaveText("두 화면의 가입률이 10%로 같습니다.");
    await expect(status).toHaveText(`컨설팅 프로젝트 ${consultingCount}개`);

    await reader.getByRole("button", { name: "닫기" }).click();
    await expect(reader).not.toBeVisible();
    await expect(insight).toBeFocused();
    await expect(filters.locator('[data-filter="consulting"]')).toHaveAttribute("aria-pressed", "true");
    await expect(status).toHaveText(`컨설팅 프로젝트 ${consultingCount}개`);
    expect(new URL(page.url()).searchParams.get("field")).toBe("consulting");
    expect(new URL(page.url()).searchParams.has("case")).toBe(false);
  });

  test("직접 연 리더 주소에서 본문을 띄우고 case만 닫음", async ({ page }) => {
    await page.goto("/?field=consulting&case=insight");

    const reader = page.locator(".case-reader");
    await expect(reader).toBeVisible();
    await expect(reader.locator("#reader-title")).toHaveText("Kinsight");
    await expect(reader.locator("#reader-title")).toBeFocused();
    await expect(page.locator('.filters [data-filter="consulting"]')).toHaveAttribute("aria-pressed", "true");

    await reader.getByRole("button", { name: "닫기" }).click();
    await expect(reader).not.toBeVisible();
    expect(new URL(page.url()).searchParams.get("field")).toBe("consulting");
    expect(new URL(page.url()).searchParams.has("case")).toBe(false);
  });

  test("리더 안의 프로젝트 링크와 뒤로·앞으로 이동이 본문을 맞춤", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 500 });
    await page.goto("/#work");

    const filters = page.locator(".filters");
    const status = page.locator("#result-count");
    const archive = page.locator('.project-link[href="/projects/ars-archive/"]');
    const developmentCount = await fieldProjectCount(page, "development");
    await filters.locator('[data-filter="development"]').click();
    await expect(status).toHaveText(`개발 프로젝트 ${developmentCount}개`);
    await archive.focus();
    await page.keyboard.press("Enter");

    const reader = page.locator(".case-reader");
    await expect(reader).toBeVisible();
    await expect(reader.locator("#reader-title")).toHaveText("ARTIORDEX");
    expect(new URL(page.url()).searchParams.get("case")).toBe("ars-archive");

    const local = reader.locator('a[href="/projects/local-vllm/"]');
    await local.scrollIntoViewIfNeeded();
    const archiveScroll = await reader.evaluate((dialog) => dialog.scrollTop);
    expect(archiveScroll).toBeGreaterThan(0);
    await local.click();
    await expect(reader.locator("#reader-title")).toHaveText("local-vllm");
    expect(new URL(page.url()).searchParams.get("case")).toBe("local-vllm");

    await page.goBack();
    await expect(reader.locator("#reader-title")).toHaveText("ARTIORDEX");
    await expect.poll(() => reader.evaluate((dialog) => dialog.scrollTop)).toBe(archiveScroll);
    expect(new URL(page.url()).searchParams.get("case")).toBe("ars-archive");
    await page.goForward();
    await expect(reader.locator("#reader-title")).toHaveText("local-vllm");
    expect(new URL(page.url()).searchParams.get("case")).toBe("local-vllm");

    await reader.getByRole("button", { name: "닫기" }).click();
    await expect(reader).not.toBeVisible();
    await expect(archive).toBeFocused();
    await expect(status).toHaveText(`개발 프로젝트 ${developmentCount}개`);
    const url = new URL(page.url());
    expect(url.searchParams.get("field")).toBe("development");
    expect(url.searchParams.has("case")).toBe(false);
    expect(url.hash).toBe("#work");
  });

  test("모바일 메뉴를 키보드로 열고 섹션 링크에서 닫음", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const menu = page.getByRole("button", { name: "메뉴" });
    const work = page.locator('#site-nav a[href="#work"]');
    await expect(menu).toBeVisible();
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator('#site-nav a[href="#about"]')).toBeFocused();

    await work.click();
    await expect(page).toHaveURL(/#work$/);
    await expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  test("다크 모드 설정을 다음 프로젝트 페이지에도 적용함", async ({ page }) => {
    await page.goto("/");
    const theme = page.getByRole("button", { name: "다크 모드" });
    await theme.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(theme).toHaveAttribute("aria-pressed", "true");

    await page.goto("/projects/local-vllm/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "다크 모드" })).toHaveAttribute("aria-pressed", "true");
  });

  test("동작 줄이기 환경에서는 정지 상태로 시작하고 사용자가 재생을 바꿀 수 있음", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const toggle = page.locator(".motion-toggle");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(toggle).toHaveAttribute("aria-label", "자동 움직임 켜기");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
    await expect(toggle).toHaveAttribute("aria-label", "자동 움직임 멈추기");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(toggle).toHaveAttribute("aria-label", "자동 움직임 켜기");
  });

  test("키보드로 본문 건너뛰기와 Inside 장면을 선택함", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.locator('.skip[href="#main"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);

    await page.addInitScript(() => localStorage.setItem("shiwoo-motion", "off"));
    await page.goto("/inside/");
    const editions = page.locator(".editions");
    const design = editions.locator('[data-edition="design"]');
    const build = editions.locator('[data-edition="build"]');
    await design.focus();
    await page.keyboard.press("ArrowRight");
    await expect(build).toHaveAttribute("aria-pressed", "true");
    await expect(build).toBeFocused();
    await page.keyboard.press("Home");
    await expect(editions.locator('[data-edition="type"]')).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("공개 작업 목록", () => {
  test("직무, 주제, 검색 조건을 주소와 새로고침에 보존하고 초기화함", async ({ page }) => {
    await page.goto("/projects/?field=development&source=journal&view=notes#archive");

    const controls = page.locator(".index-controls");
    const search = page.getByRole("searchbox", { name: "프로젝트 검색" });
    const topic = page.getByRole("combobox", { name: "주제별 검색" });
    const design = page.locator('.role-picks [data-role="디자인"]');
    const cards = page.locator(".project.listing");
    const total = await fieldProjectCount(page, "all");
    await expect(controls).toBeVisible();
    await expect(page.locator(".total strong")).toHaveText(String(total));

    await design.click();
    await search.fill("local-vllm");
    await topic.selectOption("AI·검색");
    await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(1);
    await expect(page.locator('.project.listing:not([hidden]) h2')).toHaveText("local-vllm");
    let url = new URL(page.url());
    expect(url.searchParams.get("role")).toBe("디자인");
    expect(url.searchParams.get("topic")).toBe("AI·검색");
    expect(url.searchParams.get("q")).toBe("local-vllm");
    expect(url.searchParams.get("field")).toBe("development");

    await page.reload();
    await expect(design).toHaveAttribute("aria-pressed", "true");
    await expect(search).toHaveValue("local-vllm");
    await expect(topic).toHaveValue("AI·검색");
    await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(1);

    await search.fill("nothing matches this query");
    await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(0);
    await expect(page.locator("#empty")).toBeVisible();
    await expect(page.locator(".total strong")).toHaveText("0");
    expect(new URL(page.url()).searchParams.get("q")).toBe("nothing matches this query");

    const reset = page.getByRole("button", { name: "조건 초기화" });
    await reset.click();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue("");
    await expect(topic).toHaveValue("");
    await expect(page.locator('.role-picks [data-role="전체"]')).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(total);
    url = new URL(page.url());
    expect(Object.fromEntries(url.searchParams)).toEqual({ field: "development", source: "journal", view: "notes" });
    expect(url.hash).toBe("#archive");
  });

  test("직무 선택은 검색어를 유지하고 포트폴리오 링크는 모든 필터를 초기화함", async ({ page }) => {
    await page.goto("/inside/?q=Kinsight#work");
    const search = page.getByRole("searchbox", { name: "프로젝트 검색" });
    const filters = page.locator(".filters");
    const insightCards = page.locator('.project.listing:not([hidden])');
    const total = await fieldProjectCount(page, "all");
    await expect(search).toHaveValue("Kinsight");
    await expect(insightCards).toHaveCount(1);
    await expect(insightCards).toContainText(["Kinsight"]);
    await filters.locator('[data-filter="consulting"]').click();
    await expect(insightCards).toHaveCount(1);
    expect(new URL(page.url()).searchParams.get("q")).toBe("Kinsight");
    expect(new URL(page.url()).searchParams.get("field")).toBe("consulting");

    await page.locator('#site-nav a[href="#work"]').click();
    await expect(insightCards).toHaveCount(total);
    await expect(search).toHaveValue("");
    const url = new URL(page.url());
    expect(url.searchParams.has("field")).toBe(false);
    expect(url.searchParams.has("q")).toBe(false);
  });
});

test.describe("JavaScript 없이 읽기", () => {
  test("프로젝트 제목, 본문, 목차 링크가 유지됨", async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: test.info().project.use.baseURL as string,
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
      locale: "ko-KR",
      serviceWorkers: "block",
    });
    try {
      const page = await context.newPage();
      await page.goto("/projects/local-vllm/");

      await expect(page.getByRole("heading", { level: 1, name: "local-vllm" })).toBeVisible();
      const navigation = page.getByRole("navigation", { name: "프로젝트 목차" });
      await expect(navigation.getByRole("link", { name: "문제" })).toBeVisible();
      await expect(page.locator("#review")).toContainText("일곱 개의 결과 중 같은 문단을 가리키는 두 건을 묶자");
      await expect(page.locator(".demo")).toBeHidden();

      await navigation.getByRole("link", { name: "검증" }).click();
      await expect(page).toHaveURL(/#review$/);
      await expect(page.locator("#review")).toBeVisible();
    } finally {
      await context.close();
    }
  });
});

test.describe("독립 페이지에서 직접 열린 리더", () => {
  const directCases = [
    { url: "/inside/?case=insight#work", slug: "insight", hash: "#work" },
    { url: "/?case=ars-archive#work", slug: "ars-archive", hash: "#work" },
    { url: "/inside/?case=insight", slug: "insight", hash: "" },
  ] as const;

  for (const directCase of directCases) {
    test(`${directCase.url}에서 열고 Esc 후 대응 카드를 보이게 복원함`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(directCase.url);

      const reader = page.locator(".case-reader");
      const title = reader.locator("#reader-title");
      const trigger = page.locator(`#work .project-link[href="/projects/${directCase.slug}/"]`);
      await expect(reader).toBeVisible();
      await expect(title).toBeFocused();
      await expect(trigger).toBeVisible();
      expect(new URL(page.url()).searchParams.get("case")).toBe(directCase.slug);
      expect(new URL(page.url()).hash).toBe(directCase.hash);

      await page.keyboard.press("Escape");
      await expect(reader).not.toBeVisible();
      await expect(trigger).toBeFocused();
      await expect(trigger).toBeInViewport({ ratio: 0.1 });
      const url = new URL(page.url());
      expect(url.searchParams.has("case")).toBe(false);
      expect(url.hash).toBe(directCase.hash);
    });
  }
});

test("Inside 헤더의 다섯 메뉴가 중간 프레임을 거쳐 제목을 헤더 아래에 맞춤", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/inside/#top");
  for (const id of ["about","work","expertise","method","channels"]) {
    const box = (await page.locator('#site-nav a[href="#'+id+'"]').boundingBox())!;
    await page.evaluate(target => {
      const samples = new Set<number>();
      const record = () => samples.add(scrollY);
      window.addEventListener("scroll", record);
      document.getElementById(target)!.addEventListener("focus", () => {
        window.removeEventListener("scroll", record);
        document.body.dataset.samples = String(samples.size);
      }, { once: true });
    }, id);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator("#"+id)).toBeFocused();
    expect(Number(await page.locator("body").getAttribute("data-samples"))).toBeGreaterThan(1);
    const delta = await page.locator("#"+id).evaluate(el =>
      el.getBoundingClientRect().top - document.querySelector("header")!.getBoundingClientRect().bottom);
    expect(Math.abs(delta)).toBeLessThan(1);
  }
});
