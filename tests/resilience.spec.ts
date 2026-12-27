/*
파일명: resilience.spec.ts
경로: tests/resilience.spec.ts
목적: 기록·연락·목록을 브라우저 권한 제한과 기록 복구 상황에서 확인함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { expect, test, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

async function fieldProjectCount(page: Page, field: string) {
  return page.locator(".project.listing").evaluateAll((projects, activeField) =>
    projects.filter(project => activeField === "all" ||
      (project as HTMLElement).dataset.fields?.split(/\s+/).includes(activeField)).length,
  field);
}

for (const path of ["/", "/inside/"]) {
  test(`${path}에서 기록 노트와 채널 링크를 읽고 외부로 이동하지 않음`, async ({ page, baseURL }) => {
    const outside: string[] = [];
    await page.route("**/*", route => {
      if (new URL(route.request().url()).origin === baseURL) return route.continue();
      outside.push(route.request().url());
      return route.abort();
    });
    await page.goto(path + "#method");
    const journal = page.locator("#method");
    await expect(journal.locator("a.log-link")).toHaveCount(0);
    await expect(journal.locator("#notion-info")).toHaveCount(0);
    await expect(page.locator('a[href*="Shiver-Life-Journal-Log"]')).toHaveCount(0);

    const digital = page.locator('#channels .networks a[href*="Shiver-Digital-Log"]');
    await expect(digital).toHaveCount(1);
    await expect(digital).toHaveAttribute("href", /23f92a86c03b8073abbbfb5ee14be57e/);
    await expect(digital).toHaveAttribute("target", "_blank");
    await expect(digital).toHaveAttribute("rel", /noreferrer/);
    const featured = page.locator("#channels .youtube");
    await expect(featured).toHaveCount(1);
    await expect(featured).toHaveAttribute("href", "https://www.youtube.com/@artiordex");
    await expect(featured).toBeVisible();
    if (path === "/") {
      const youtube = page.locator('.hero .social a[aria-label="YouTube · @artiordex"]');
      await expect(youtube).toHaveCount(1);
      await expect(youtube).toHaveAttribute("href", "https://www.youtube.com/@artiordex");
      await expect(youtube).toHaveAccessibleName("YouTube · @artiordex");
    }
    await expect(page.locator('#contact a[href*="github.com"], #contact a[href*="linkedin.com"]')).toHaveCount(0);

    const meeting = journal.locator("#journal-work + details");
    await meeting.locator("summary").press("Enter");
    await expect(journal.locator("#note-meeting")).toContainText("월요일");
    await expect(meeting.locator("p").first()).toContainText("월요일");
    for (const note of await journal.locator("#journal-life ~ details").all()) {
      await note.locator("summary").press("Space");
      await expect(note.locator("p")).toBeVisible();
    }
    await expect(journal.locator("#journal-life")).toBeVisible();
    await expect(journal.locator("#journal-life ~ details")).toHaveCount(2);
    expect(outside).toEqual([]);
  });
}

test("넓은 화면에서도 맨 위로 화살표가 하단에 도착했을 때와 마우스 진입 때 튀어 오름", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/inside/");
  const top = page.locator(".credits .to-top");
  await top.evaluate(button => {
    button.addEventListener("animationstart", event => {
      if ((event as AnimationEvent).animationName === "top-bounce") {
        button.dataset.bounces = String(Number(button.dataset.bounces || 0) + 1);
      }
    });
    button.scrollIntoView({behavior: "instant"});
  });
  await expect(top).toHaveAttribute("data-bounces", "1");
  await expect(top).not.toHaveClass(/arrive/);
  await top.hover();
  await expect(top).toHaveAttribute("data-bounces", "2");
});

test("하단 맨 위 화살표가 모바일과 데스크톱에서 원형 버튼 중앙에 놓이고 맨 위로 이동함", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const credits = page.locator(".credits");
    const top = credits.locator(".to-top");
    const icon = top.locator("svg.icon");
    await expect(top).toHaveAttribute("href", "#top");
    await expect(top).toHaveAccessibleName("맨 위로");
    await expect(top).toHaveCSS("border-radius", "50%");
    await expect(top).toBeVisible();
    await expect(icon).toBeVisible();
    await expect(icon.locator("use")).toHaveAttribute("href", "#up");

    const [creditBox, topBox, iconBox] = await Promise.all([
      credits.boundingBox(), top.boundingBox(), icon.boundingBox(),
    ]);
    expect(creditBox).not.toBeNull();
    expect(topBox).not.toBeNull();
    expect(iconBox).not.toBeNull();
    expect(Math.abs(topBox!.x + topBox!.width - (creditBox!.x + creditBox!.width))).toBeLessThan(2);
    expect(Math.abs(iconBox!.x + iconBox!.width / 2 - (topBox!.x + topBox!.width / 2))).toBeLessThan(1);
    expect(Math.abs(iconBox!.y + iconBox!.height / 2 - (topBox!.y + topBox!.height / 2))).toBeLessThan(1);
    expect(Math.abs((topBox!.y + topBox!.height / 2) - (creditBox!.y + creditBox!.height / 2))).toBeLessThan(2);
    expect(topBox!.width).toBe(topBox!.height);
    expect(iconBox!.width).toBeGreaterThan(0);
    expect(iconBox!.height).toBeGreaterThan(0);
    await expect(page.locator('#contact a[href*="github.com"], #contact a[href*="linkedin.com"]')).toHaveCount(0);

    await top.scrollIntoViewIfNeeded();
    await top.hover();
    await expect(icon).toHaveCSS("animation-name", "none");
    await top.click();
    await expect(page).toHaveURL(/#top$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);
  }
});

test("메일 주소를 복사하고 권한이 없으면 선택한 주소를 유지함", async ({ page }) => {
  await page.addInitScript(() => {
    let first = true;
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (value: string) => {
        if (!first) throw new DOMException("blocked", "NotAllowedError");
        first = false;
        document.documentElement.dataset.copied = value;
      } },
    });
  });
  await page.goto("/inside/#contact");
  const copy = page.getByRole("button", { name: "이메일 주소 복사" });
  await copy.click();
  const address = await page.locator("a.email span").innerText();
  await expect(page.locator("html")).toHaveAttribute("data-copied", address);
  await expect(page.locator("a.email")).toHaveAttribute("href", "mailto:" + address);
  await expect(page.locator(".copy-status")).toHaveText(/복사했습니다/);
  await copy.click();
  await expect(page.locator(".copy-status")).toHaveText(/직접 복사/);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(address);
});

test("저장소와 방문 기록을 차단해도 메뉴, 검색, 테마와 직접 상세 이동을 유지함", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    const blocked = () => { throw new DOMException("disabled", "SecurityError"); };
    Object.defineProperty(window, "localStorage", { get: blocked });
    Object.defineProperty(window, "sessionStorage", { get: blocked });
    history.replaceState = blocked;
    history.pushState = blocked;
  });
  await page.setViewportSize({width:390, height:844});
  await page.goto("/inside/?q=Kgraph&view=design#archive");
  await expect(page.locator("#archive")).toBeVisible();
  await page.locator(".menu-toggle").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".menu-toggle")).toBeFocused();
  await page.locator(".theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("searchbox").fill("Kinsight");
  await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(1);
  await expect(page.locator(".project.listing:not([hidden])")).toContainText(["Kinsight"]);
  await page.getByRole("searchbox").fill("");
  await page.locator(".filters [data-filter=consulting]").click();
  await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(await fieldProjectCount(page, "consulting"));
  await page.locator('.project-link[href="/projects/insight/"]').click();
  await expect(page).toHaveURL(/\/projects\/insight\/$/);
  await expect(page.locator("#signup")).toBeVisible();
  await page.goto("/inside/?case=insight");
  await expect(page.locator(".case-reader")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".case-reader")).toBeHidden();
  expect(errors).toEqual([]);
});

test("프로젝트 복합 검색과 앞뒤 이동에서 다른 주소 조건을 잃지 않음", async ({ page }) => {
  await page.goto("/inside/?source=journal&view=notes#archive");
  const search = page.getByRole("searchbox", { name: "프로젝트 검색" });
  const cards = page.locator(".project.listing:not([hidden])");
  const total = await fieldProjectCount(page, "all");
  for (const [term, title] of [
    ["가입률 통계","Kinsight"], ["지식 그래프","Kgraph"],
    ["ＫＭＣＰ","KMCP"], ["센서 품질","Kedge"],
  ]) {
    await search.fill(term);
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText(title);
  }
  await search.fill("공공데이터");
  await expect(cards).toHaveCount(2);
  await page.locator("#site-nav a[href='#method']").click();
  await search.fill("한난 과기부");
  await expect(page.locator("#empty")).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue("공공데이터");
  await expect(cards).toHaveCount(2);
  await page.goForward();
  await expect(search).toHaveValue("한난 과기부");
  await page.locator("#reset").click();
  const url = new URL(page.url());
  expect(Object.fromEntries(url.searchParams)).toEqual({source: "journal",view:"notes"});
  expect(url.hash).toBe("#method");
  await expect(page.locator(".total strong")).toHaveText(String(total));
  await expect(page.locator("[data-archive-link]")).toHaveAttribute("href", /\/projects\/$/);
});

test("임의 조건을 실행하지 않고 긴 검색을 제한하며 한글 조합이 끝나면 결과를 갱신함", async ({ page }) => {
  const params = new URLSearchParams({field: '"]', role:"invalid",topic:"bad",case:"missing",q:"ㄱ".repeat(150)});
  await page.goto("/?" + params);
  const total = await fieldProjectCount(page, "all");
  await expect(page.locator(".filters [data-filter=all]")).toHaveAttribute("aria-pressed","true");
  await expect(page.locator(".case-reader")).toBeHidden();
  const search = page.getByRole("searchbox");
  expect((await search.inputValue()).length).toBe(120);
  await page.locator("#reset").click();
  await expect(page.locator(".total strong")).toHaveText(String(await fieldProjectCount(page, "all")));
  await search.evaluate((el: HTMLInputElement) => {
    el.value = "가입률";
    el.dispatchEvent(new InputEvent("input", {isComposing:true, bubbles:true}));
  });
  await expect(page.locator(".total strong")).toHaveText(String(total));
  await search.dispatchEvent("compositionend");
  await expect(page.locator(".total strong")).toHaveText("1");
  await page.locator("[data-archive-link]").click();
  await expect(page.getByRole("searchbox")).toHaveValue("가입률");
});

test("자바스크립트 파일이 차단돼도 자기소개·대표 작업·노션과 연락 링크를 제공함", async ({ page }) => {
  await page.setViewportSize({width:320,height:710});
  await page.route("**/*.js", route => route.abort());
  await page.goto("/inside/");
  await expect(page.locator(".inside-static")).toBeVisible();
  await expect(page.locator(".editions")).toBeHidden();
  await expect(page.locator(".identities button").first()).toBeHidden();
  await expect(page.locator("#site-nav")).toBeVisible();
  await expect(page.locator("#method .log-link")).toHaveCount(0);
  await expect(page.locator('#channels .networks a[href*="Shiver-Digital-Log"]')).toHaveCount(1);
  await expect(page.locator(".email")).toBeVisible();
  await page.locator(".project-link").first().click();
  await expect(page).toHaveURL(/\/projects\/local-vllm\/$/);
  await expect(page.locator("article")).toBeVisible();
});

test("알 수 없는 경로를 404로 안내하고 사용자가 목록으로 이동함", async ({ page }) => {
  const response = await page.goto("/projects/unknown-local-example/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading")).toHaveText("페이지를 찾을 수 없습니다");
  await page.getByRole("link", {name:"프로젝트 찾기"}).click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("개별 글을 펼쳐 공유하고 검색어·프로젝트 선택과 무관한 주소만 복사함", async ({page,baseURL}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    let count = 0;
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (value:string) => {
        count++;
        if (count === 1) {
          await new Promise(resolve => window.addEventListener("reject-first",resolve,{once:true}));
          throw new DOMException("blocked","NotAllowedError");
        }
        if (count === 3) throw new DOMException("blocked","NotAllowedError");
        document.documentElement.dataset.copied = value;
      } },
    });
  });
  await page.goto("/inside/?field=consulting&q=sample&view=notes#note-reading");
  const link = baseURL + "/inside/#note-reading";
  const entry = page.locator("details:has(> #note-reading)");
  await expect(entry).toHaveJSProperty("open",true);
  await expect(page.locator("#note-reading")).toBeInViewport();
  const copy = entry.getByRole("button",{name: "글 주소 복사"});
  await copy.click();
  await copy.click();
  await expect(page.locator("html")).toHaveAttribute("data-copied", link);
  await page.evaluate(() => window.dispatchEvent(new Event("reject-first")));
  await expect(entry.getByRole("status")).toHaveText("복사했습니다.");
  await expect(entry.getByRole("textbox")).toHaveCount(0);
  await copy.click();
  const input = entry.getByRole("textbox");
  await expect(input).toHaveValue(link);
  await expect(input).toBeFocused();
  expect(await input.evaluate((el: HTMLInputElement) => el.value.slice(el.selectionStart!, el.selectionEnd!))).toBe(link);
  await page.goto("/inside/#note-meeting");
  await expect(page.locator("#note-meeting")).toContainText("월요일");
  await expect(page.locator("#note-meeting")).toBeInViewport();
  await page.getByRole("link",{name:"주간 보고서 자동화 체험하기"}).click();
  await expect(page).toHaveURL(/inside\/\?view=design$/);
  await expect(page.locator('#study[data-step="question"]')).toBeVisible();
  await expect(page.locator("#client-question")).toContainText("혹시 이런 것도 자동으로 되나요?");
});

test("관찰 API가 없는 브라우저는 정적 소개에서 기록과 연락으로 이어짐", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window,"IntersectionObserver",{value:undefined});
    Object.defineProperty(window,"ResizeObserver",{value:undefined});
  });
  await page.goto("/inside/");
  await expect(page.locator(".inside-static")).toBeVisible();
  await page.locator(".inside-static a").click();
  await expect(page.locator("#note-meeting")).toBeInViewport();
  await expect(page.locator("[data-copy-email]")).toBeVisible();
  expect(errors).toEqual([]);
});

test("필터 밖의 프로젝트를 닫으면 선택한 분야로 돌아오며 직접 링크는 대표 카드에 복귀함", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  for (const [path,target] of [
    ["/inside/?field=consulting&case=vector-engine", ".filters [data-filter=consulting]"],
    ["/?field=consulting&case=vector-engine", ".filters [data-filter=consulting]"],
    ["/inside/?case=local-vllm#work", '.project-link[href="/projects/local-vllm/"]'],
  ]) {
    await page.goto(path);
    await expect(page.locator("#reader-title")).toBeFocused();
    await page.keyboard.press("Escape");
    const returnTarget = page.locator(target);
    await expect(returnTarget).toBeFocused();
    await expect(returnTarget).toBeInViewport();
    if (path.includes("consulting")) {
      const [targetTop, headerBottom] = await Promise.all([
        returnTarget.evaluate(element => element.getBoundingClientRect().top),
        page.locator(".site-header").evaluate(element => element.getBoundingClientRect().bottom),
      ]);
      expect(targetTop).toBeGreaterThanOrEqual(headerBottom);
    }
    if(path.includes("consulting")) await expect(page.locator(".project.listing:not([hidden])")).toHaveCount(await fieldProjectCount(page, "consulting"));
  }
});

test("책상 장면에 들어갈 때만 원화를 요청하고 실패하면 화면과 배선을 보존한 뒤 재시도함", async ({page}) => {
  let tries = 0;
  await page.route(/workspace.*\.webp/, route => ++tries === 1 ? route.abort() : route.continue());
  await page.goto("/inside/",{waitUntil:"networkidle"});
  expect(tries).toBe(0);
  const notes=page.locator('[data-edition="notes"]');
  const failed = page.waitForEvent("requestfailed", request => request.url().includes("workspace"));
  await notes.click();
  await failed;
  await expect(page.locator("#desk-outline")).toHaveCSS("opacity","1");
  await expect(page.locator("#desk-art")).toHaveCSS("opacity","0");
  await expect(page.locator("#desk-camera")).toHaveCSS("opacity","1");
  await page.locator('[data-edition="ask"]').click();
  await notes.click();
  await expect(page.locator("#desk-art")).toHaveCSS("opacity","1");
  await expect(page.locator("#desk-outline")).toHaveCSS("opacity","0");
  expect(tries).toBe(2);
});
