/*
파일명: gallery.spec.ts
경로: tests/gallery.spec.ts
목적: 통합 프로젝트 갤러리의 필터, 표시, 반응형 배치와 키보드 동작을 검증함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { expect, test, type Locator, type Page } from "@playwright/test";

async function fieldProjectCount(page: Page, field: string) {
  return page.locator(".project.listing").evaluateAll((projects, activeField) =>
    projects.filter(project => activeField === "all" ||
      (project as HTMLElement).dataset.fields?.split(/\s+/).includes(activeField)).length,
  field);
}

type HoverAnimation = { name: string; iterations: number; endTime: number; startTime: number };

async function hoverAnimations(art: Locator): Promise<HoverAnimation[]> {
  return art.evaluate(svg => svg.getAnimations({ subtree: true }).flatMap(animation => {
    if (!(animation instanceof CSSAnimation) || !animation.animationName.startsWith("hover-")) return [];
    const effect = animation.effect as KeyframeEffect | null;
    if (!effect?.target || effect.target === svg) return [];
    const timing = effect.getComputedTiming();
    return [{
      name: animation.animationName,
      iterations: Number(timing.iterations),
      endTime: Number(timing.endTime),
      startTime: Number(animation.startTime),
    }];
  }));
}

async function waitOneFrame(page: Page) {
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
}

const roles = [
  { field: "design", role: "디자인", count: 10 },
  { field: "consulting", role: "컨설팅", count: 10 },
  { field: "development", role: "개발", count: 25 },
] as const;

test.describe("통합 프로젝트 갤러리", () => {
  test("홈, Inside, 전체 목록에서 28개 대표 작업과 같은 분야 필터를 제공함", async ({ page }) => {
    for (const path of ["/", "/inside/", "/projects/"]) {
      await page.goto(path);
      const cards = page.locator(".project.listing");
      const visibleCards = page.locator(".project.listing:not([hidden])");
      const hiddenCards = page.locator(".project.listing[hidden]");
      const total = await fieldProjectCount(page, "all");
      const controls = page.locator(".index-controls .filters.role-picks");
      await expect(cards).toHaveCount(28);
      await expect(visibleCards).toHaveCount(total);
      await expect(hiddenCards).toHaveCount(0);
      await expect(controls).toBeVisible();

      for (const { field, role, count } of roles) {
        const expected = await fieldProjectCount(page, field);
        expect(expected, `${path} ${field} cards`).toBe(count);
        const button = controls.locator(`[data-filter="${field}"][data-role="${role}"]`);
        await button.click();
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await expect(visibleCards).toHaveCount(expected);
        await expect(cards).toHaveCount(28);
        await expect(hiddenCards).toHaveCount(28 - expected);
        await expect(page.locator("#result-count")).toHaveText(`${role} 프로젝트 ${expected}개`);

        const params = new URL(page.url()).searchParams;
        if (path === "/projects/") expect(params.get("role")).toBe(role);
        else expect(params.get("field")).toBe(field);
      }
    }
  });

  test("갤러리 배치를 5열, 3열, 2열로 바꾸고 28개 SVG 표지를 둠", async ({ page }) => {
    const grid = page.locator("#work .works.list");
    for (const [width, columns] of [[1440, 5], [1024, 3], [390, 2]] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(grid.locator(".project.listing")).toHaveCount(28);
      const actual = await grid.evaluate(element =>
        getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
      );
      expect(actual, `${width}px grid columns`).toBe(columns);
      await expect(grid.locator(".project .cover svg.art")).toHaveCount(28);
    }
  });

  test("스크롤하는 동안 갤러리 상태가 켜지고 각 카드가 한 번 표시됨", async ({ page }) => {
    await page.goto("/");
    const cards = page.locator("#work .project.listing");
    const eagerArt = cards.first().locator(".cover svg.art");
    const lazyCard = cards.nth(8);
    const lazyArt = lazyCard.locator(".cover svg.art");
    const initialArtwork = await cards.evaluateAll(projects => projects.map(project =>
      project.querySelector(".cover svg.art")?.childElementCount ?? 0,
    ));
    expect(initialArtwork.slice(0, 7).every(children => children > 0)).toBe(true);
    expect(initialArtwork.slice(7).every(children => children === 0)).toBe(true);
    await expect.poll(() => eagerArt.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await lazyCard.scrollIntoViewIfNeeded();
    await expect.poll(() => lazyArt.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await expect.poll(() => page.locator("#work.in-view, #work .in-view").count()).toBeGreaterThan(0);

    await page.locator("#work").scrollIntoViewIfNeeded();

    // 기본 데스크톱 너비의 다섯 열을 한 행씩 실제로 탐색하고 각 행의 도안 전체를 확인함
    for (let row = 0; row < 6; row++) {
      await cards.nth(row * 5).scrollIntoViewIfNeeded();
      await expect.poll(() => cards.evaluateAll((items, start) =>
        items.slice(start, start + 5).filter(card =>
          card.classList.contains("seen") && card.querySelector(".cover svg.art")?.childElementCount
        ).length, row * 5)).toBe(Math.min(5,28 - row*5));
    }
    await expect(page.locator("#work .project.listing.seen")).toHaveCount(28);
  });

  test("Inside는 스크롤 거리에 맞춰 보이는 카드만 왼쪽부터 올리고 초점과 동작 줄이기를 우선함", async ({page}) => {
    await page.emulateMedia({reducedMotion: "no-preference"});
    await page.goto("/inside/#top");
    await page.evaluate(() => document.fonts.ready);
    const cards = page.locator("#work .works > .listing:not([hidden])");
    const scroll = async (distance: number) => {
      await cards.first().evaluate((card, px) => {
        window.scrollTo({top: (card as HTMLElement).offsetTop - innerHeight + px, behavior: "instant"});
      }, distance);
      await waitOneFrame(page);
      await waitOneFrame(page);
    };
    for (const width of [1440, 390]) {
      await page.setViewportSize({width, height: 820});
      await scroll(90);
      const opacity = () => cards.evaluateAll(nodes => nodes.slice(0,2).map(el=>Number(getComputedStyle(el).opacity)));
      const [first, second] = await opacity();
      expect(first).toBeLessThan(1);
      expect(first).toBeGreaterThan(second);
      expect(second).toBeGreaterThan(0);
      await scroll(235);
      expect(await opacity()).toEqual([1,1]);
      await scroll(90);
      expect((await opacity())[0]).toBeCloseTo(first, 1);
    }
    await cards.nth(1).locator(":scope > .project-link").evaluate(el => (el as HTMLElement).focus({preventScroll:true}));
    await expect(cards.nth(1)).toHaveCSS("opacity", "1");
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(cards.first()).toHaveCSS("opacity","1");
    await expect(cards.first()).toHaveCSS("transform","none");
  });

  test("갤러리 자동 움직임은 일시 정지하고 동작 줄이기 설정을 따름", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const toggle = page.locator(".gallery-motion");
    const panel = page.locator("#archive");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(panel).not.toHaveClass(/motion-active/);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(panel).toHaveClass(/motion-active/);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(panel).not.toHaveClass(/motion-active/);
  });

  test("첫 일곱 프로젝트 카드를 모두 같은 페이지 리더로 엶", async ({ page }) => {
    const cases = [
      ["local-vllm", "local-vllm"],
      ["insight", "Kinsight"],
      ["connectwon", "ConnectWon"],
      ["ars-archive", "ARTIORDEX"],
      ["kmcp", "KMCP"],
      ["agape-care", "AgapeCare"],
      ["vector-engine", "vector-engine"],
    ] as const;

    for (const [slug, title] of cases) {
      await page.goto("/");
      const trigger = page.locator(`#work .project-link[href="/projects/${slug}/"]`);
      await trigger.click();
      const reader = page.locator(".case-reader");
      await expect(reader).toBeVisible();
      await expect(reader.locator("#reader-title")).toHaveText(title);
      expect(new URL(page.url()).searchParams.get("case")).toBe(slug);
      await page.keyboard.press("Escape");
      await expect(reader).toBeHidden();
    }
  });

  test("Kpick처럼 게시 링크가 없는 카드도 요약을 키보드로 펼침", async ({ page }) => {
    await page.goto("/projects/");
    const card = page.locator("details.project.listing").filter({ hasText: "Kpick" });
    await expect(card).toHaveCount(1);
    await expect(card).not.toHaveAttribute("open");
    const summary = card.locator("summary.project-link");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(card).toHaveAttribute("open", "");
    await expect(card.locator("p")).toBeVisible();
  });

  test("커서가 모든 카드의 표지와 제목에 닿으면 반복하는 전용 도안 애니메이션을 시작함", async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects/");

    const cards = page.locator("#archive .project.listing");
    await expect(cards).toHaveCount(28);
    await expect(page.locator(".gallery-motion")).toHaveAttribute("aria-pressed", "false");

    const namesByCard: string[][] = [];
    for (let row = 0; row < 6; row++) {
      await page.mouse.move(0, 0);
      const rowStart = row * 5;
      await cards.nth(rowStart).evaluate(card => card.scrollIntoView({ block: "center", behavior: "instant" }));
      // 각 행의 좌표를 한 프레임에 읽어 추적용 DOM 스냅샷 생성이 진입 효과를 지연하지 않게 함
      await page.waitForFunction(start => {
        const cards = Array.from(document.querySelectorAll("#archive .project.listing"));
        return cards.slice(start, start + 5).every(card =>
          card.classList.contains("in-view") && card.querySelector(".project-link .art")?.childElementCount);
      }, rowStart);
      const targets = await cards.evaluateAll((list, start) => list.slice(start, start + 5).map((card, i) => {
        const selector = i % 2 ? ".project-link :is(h2,h3)" : ".project-link .cover";
        const box = card.querySelector(selector)!.getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      }), rowStart);
      for (const [column, target] of targets.entries()) {
        const index = rowStart + column;
        const art = cards.nth(index).locator(":scope > .project-link .art");
        await page.mouse.move(target.x, target.y);
        const animations = await hoverAnimations(art);
        expect(animations.length, `Card ${index + 1} starts a hover keyframe`).toBeGreaterThan(0);
        expect(animations.every(animation =>
          animation.iterations === Infinity && animation.endTime === Infinity,
        ), `Card ${index + 1} hover animation repeats`).toBe(true);

        namesByCard[index] = [...new Set(animations.map(animation => animation.name))];
      }
    }
    expect(namesByCard).toHaveLength(28);
    const nameUseCounts = new Map<string, number>();
    for (const names of namesByCard) {
      for (const name of names) nameUseCounts.set(name, (nameUseCounts.get(name) ?? 0) + 1);
    }
    for (const [index, names] of namesByCard.entries()) {
      expect(
        names.filter(name => nameUseCounts.get(name) === 1).length,
        `Card ${index + 1} has at least one unique hover keyframe`,
      ).toBeGreaterThan(0);
    }
  });

  test("키보드 포커스도 도안을 재생하고 포인터 재진입 때 다시 시작함", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects/");

    const toggle = page.locator(".gallery-motion");
    const firstLink = page.locator("#archive .project.listing .project-link").first();
    const firstArt = firstLink.locator(".art");
    await toggle.focus();
    await page.keyboard.press("Tab");
    await expect(page.locator(".gallery-skip")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(firstLink).toBeFocused();
    await expect.poll(() => firstArt.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await waitOneFrame(page);
    const focusedAnimations = await hoverAnimations(firstArt);
    expect(focusedAnimations.length).toBeGreaterThan(0);

    const replayCard = page.locator("#archive .project.listing").nth(12);
    const replayArt = replayCard.locator(":scope > .project-link .art");
    const replayTarget = replayCard.locator(".project-link h2, .project-link h3");
    await replayTarget.hover();
    await expect(replayCard).toHaveClass(/in-view/);
    await expect.poll(() => replayArt.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await waitOneFrame(page);
    const firstEntry = await hoverAnimations(replayArt);
    expect(firstEntry.length).toBeGreaterThan(0);

    await page.mouse.move(0, 0);
    await waitOneFrame(page);
    await expect.poll(() => hoverAnimations(replayArt)).toHaveLength(0);
    await replayTarget.hover();
    await waitOneFrame(page);
    const secondEntry = await hoverAnimations(replayArt);
    expect(secondEntry.map(animation => animation.name).sort()).toEqual(
      firstEntry.map(animation => animation.name).sort(),
    );
    const priorStartTimes = new Set(firstEntry.map(animation => animation.startTime));
    expect(secondEntry.some(animation => !priorStartTimes.has(animation.startTime))).toBe(true);
  });

  test("갤러리 일시 정지 중에는 커서가 새 도안 애니메이션을 시작하지 않음", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects/");
    const toggle = page.locator(".gallery-motion");
    const card = page.locator("#archive .project.listing").nth(12);
    const art = card.locator(":scope > .project-link .art");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveClass(/in-view/);
    await expect.poll(() => art.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await card.locator(".project-link .cover").hover();
    await waitOneFrame(page);
    await expect.poll(() => hoverAnimations(art)).toHaveLength(0);
  });

  test("동작 줄이기 환경은 갤러리 커서 도안을 정지함", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects/");
    const toggle = page.locator(".gallery-motion");
    const card = page.locator("#archive .project.listing").nth(12);
    const art = card.locator(":scope > .project-link .art");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveClass(/in-view/);
    await expect.poll(() => art.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await card.locator(".project-link h2, .project-link h3").hover();
    await waitOneFrame(page);
    await expect.poll(() => hoverAnimations(art)).toHaveLength(0);
  });

  test("Inside 동작 줄이기는 커서가 닿을 때만 유한 도안을 재생하고 명시적 일시 정지는 우선함", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/inside/#work");
    const toggle = page.locator(".gallery-motion");
    const card = page.locator("#work .project.listing").first();
    const art = card.locator(":scope > .project-link .art");
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => art.evaluate(svg => svg.childElementCount)).toBeGreaterThan(0);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(await art.evaluate(svg => svg.getAnimations({ subtree: true }).length)).toBe(0);

    await card.locator(".project-link .cover").hover();
    await expect.poll(() => hoverAnimations(art)).not.toHaveLength(0);
    const interactiveAnimations = await hoverAnimations(art);
    expect(interactiveAnimations.every(animation =>
      Number.isFinite(animation.iterations) && Number.isFinite(animation.endTime),
    )).toBe(true);

    await page.mouse.move(0, 0);
    await expect.poll(() => hoverAnimations(art)).toHaveLength(0);

    await page.evaluate(() => (document.querySelector(".gallery-motion") as HTMLButtonElement).click());
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await card.locator(".project-link h2, .project-link h3").hover();
    await expect.poll(() => hoverAnimations(art)).not.toHaveLength(0);
    await page.evaluate(() => (document.querySelector(".gallery-motion") as HTMLButtonElement).click());
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => hoverAnimations(art)).toHaveLength(0);
  });
});
