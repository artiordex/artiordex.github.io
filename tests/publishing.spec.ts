/*
파일명: publishing.spec.ts
경로: tests/publishing.spec.ts
목적: 정적 배포 경로, 로컬 링크와 자원, 접근성 및 모바일 표시를 브라우저에서 확인함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
import { expect, test, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";

const site = "https://artiordex.github.io";
const cases = ["local-vllm", "insight", "connectwon", "ars-archive", "kmcp", "agape-care", "vector-engine"];
const pages = ["/", "/inside/", "/journal/work/", "/journal/life/", "/projects/", ...cases.map(slug => "/projects/" + slug + "/")];
const other = ["/curiosity/", "/executive/", "/404.html"];
test.use({ reducedMotion:"reduce" });

test("두 홈에서 About 제목 아래 왼쪽 부엉이와 오른쪽 자기소개가 일상 노트로 이어짐", async ({ page }) => {
  for (const path of ["/", "/inside/"]) {
    await page.setViewportSize({width:1440,height:900});
    await page.goto(path + "#about");
    const about = page.locator("#about");
    const owl = about.getByRole("img", { name: /부엉이/ });
    await expect(owl).toBeVisible();
    expect((await owl.boundingBox())!.width).toBeGreaterThan(300);
    await expect(about.getByRole("heading", { level: 2 })).toHaveText("About.");
    await expect(about.getByRole("heading", { level: 3 })).toContainText("민시우");
    await expect(about.locator(".bio")).toContainText("정리");
    await expect(about).not.toContainText("아티올덱스");
    for (const width of [1440, 741, 390, 320]) {
      await page.setViewportSize({width, height: 844});
      const layout = await about.evaluate(section => {
        const rect = (selector: string) => section.querySelector(selector)!.getBoundingClientRect();
        const heading = rect("h2"), picture = rect(".profile-owl"), greeting = rect("h3"), intro = rect(".profile-intro");
        return {
          below: heading.bottom <= Math.min(picture.top, greeting.top),
          beside: picture.right <= greeting.left && picture.bottom > greeting.top && picture.top < intro.bottom,
          fits: section.scrollWidth <= document.documentElement.clientWidth,
        };
      });
      expect(layout, path + " " + width).toEqual({below: true, beside: true, fits: true});
    }
    await about.getByRole("link", {name: "일상 노트"}).click();
    await expect(page.locator("#journal-life")).toBeInViewport();
    await page.locator("#journal-life + details summary").click();
    await expect(page.locator("#note-reading")).toBeVisible();
  }
});

test("사이트맵과 검색 대상, 공유 이미지, 공개 경로가 일치함", async ({ request, page }) => {
  const map = await request.get("/sitemap.xml");
  expect(map.ok()).toBeTruthy();
  const locations = [...(await map.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(entry => entry[1]);
  expect(locations.sort()).toEqual(pages.map(path => site + path).sort());
  expect(await (await request.get("/robots.txt")).text()).toContain(site + "/sitemap.xml");

  for (const path of [...pages, ...other]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    if (other.includes(path)) {
      await expect(page.locator('[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
      continue;
    }
    const metadata = await page.locator('script[type="application/ld+json"]').textContent();
    const entity = JSON.parse(metadata ?? "{}");
    expect(entity.url).toBe(site + path);
    expect(entity.name).toBe(await page.title());
    expect(entity.description).toBe(await page.locator('meta[name="description"]').getAttribute("content"));
    expect((entity.author ?? entity.mainEntity)?.name).toBe("민시우");
    expect(metadata).not.toContain("notion.com");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site + path);
    await expect(page.locator('[property="og:url"]')).toHaveAttribute("content",site + path);
    await expect(page.locator('[property="og:image"]')).toHaveAttribute("content",site + "/images/shiwoo-portfolio.png");
    await expect(page.locator('[name="description"]')).toHaveAttribute("content",/.{20,}/);
  }
  expect((await request.get("/images/shiwoo-portfolio.png")).headers()["content-type"]).toBe("image/png");
});

test("직접 접근, 내부 링크와 대상 ID, 로컬 자원, 대표 프로젝트 순환을 검증함", async ({page,baseURL}) => {
  const failures: string[] = [];
  const resources = new Set<string>();
  const ids = new Map<string,string[]>();
  const refs: {path:string; from:string; hash:string}[]=[];
  page.on("response", res => {if (res.status()>=400) failures.push(res.status()+" "+res.url());});
  page.on("pageerror",error=>failures.push(error.message));
  page.on("request", req=>resources.add(req.url()));
  for(const path of [...pages,...other]){
    await page.goto(path);
    const data=await page.evaluate(()=>({
      ids:[...document.querySelectorAll("[id]")].map(e=>e.id),
      links:[...document.querySelectorAll<HTMLAnchorElement>("a[href]")].map(a=>[a.href,a.target,a.rel]),
      covers:[...document.querySelectorAll("img")].filter(i=>!i.complete || !i.naturalWidth).map(i=>i.src),
    }));
    expect(new Set(data.ids).size,path+" 중복 ID "+data.ids.filter((id,i)=>data.ids.indexOf(id)!==i)).toBe(data.ids.length);
    expect(data.covers,path).toEqual([]);
    ids.set(path,data.ids);
    for(const [href,target,rel] of data.links){
      const url=new URL(href);
      if(url.origin===baseURL) refs.push({from:path,path:url.pathname,hash:url.hash});
      else {
        expect(["https:","mailto:"]).toContain(url.protocol);
        if(target==="_blank") expect(rel.split(" "),href).toContain("noopener");
      }
    }
    const index=cases.findIndex(slug=>path==="/projects/"+slug+"/");
    if(index>=0) {
      const next=cases[(index+1)%cases.length];
      await expect(page.getByRole("link",{name:/다음 프로젝트/})).toHaveAttribute("href","/projects/"+next+"/");
    }
  }
  for(const {from,path,hash} of refs){
    if(!ids.has(path)) failures.push(from+" → "+path);
    else if(hash && !ids.get(path)?.includes(decodeURIComponent(hash.slice(1))))failures.push(from+" → "+path+hash);
  }
  for(const resource of resources){
    if(!resource.startsWith("data:") && new URL(resource).origin!==baseURL) failures.push("외부 리소스 "+resource);
  }
  expect(failures).toEqual([]);
});

test("모바일과 태블릿 경계에서 메뉴와 기록, 긴 제목 및 상세 창이 가로로 넘치지 않음", async ({page})=>{
  const widths=[320,390,740,741,881,1101,1440];
  for (const path of ["/", "/inside/?view=design", "/projects/", "/projects/ars-archive/"]) {
    await page.goto(path);
    await page.evaluate(()=>document.fonts.ready);
    for(const width of widths){
      await page.setViewportSize({width,height:820});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth), {message:path+" "+width}).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({width:320,height:680});
  await page.goto("/inside/?case=ars-archive");
  const dialog=page.locator("dialog.case-reader");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

for (const [path,width] of [
  ["/", 1440], ["/inside/?view=notes",390], ["/inside/?view=design", 1440],
  ["/projects/?q=Kdata", 390], ["/projects/agape-care/", 1440], ["/?case=insight", 390],
  ["/inside/#method",390], ["/inside/#expertise",390], ["/inside/#expertise",1440],
  ["/journal/work/",390], ["/journal/life/",1440], ["/404.html",390],
] as const) {
  test(`자동 접근성 검사 ${path} · ${width}px`, async ({ page }) => {
    await page.setViewportSize({width,height:900});
    await page.goto(path);
    if(path.includes("method")){
      await page.locator("#journal-life + details summary").click();
      await page.locator(".theme-toggle").click();
    }
    if(path==="/")await page.locator("details.project > summary").first().click();
    if(path==="/inside/#expertise"){
      const button = page.locator(".skill-play").last();
      await button.click();
      await expect(page.locator(".is-current .skill-subtitle")).toBeVisible();
    }
    await checkAccessibility(page, path);
  });
}

test("게시 대상 이외의 이전 사진·시안과 작업 파일이 정적 빌드에 포함되지 않음", async ({request}) => {
  for (const path of ["/images/sw.png", "/images/slide_1.jpg", "/images/slide_3.jpg", "/images/sample.png", "/src/scripts/main.ts", "/tests/journeys.spec.ts", "/package.json"]) {
    const response = await request.get(path, {maxRedirects:0});
    expect(response.status(), path).toBe(404);
  }
  for (const path of ["/.nojekyll", "/fonts/Anton-OFL.txt", "/fonts/Pretendard-OFL.txt"]) {
    expect((await request.get(path)).status(),path).toBe(200);
  }
});

async function checkAccessibility(page: Page, path: string) {
  await page.addScriptTag({path:"node_modules/axe-core/axe.min.js"});
  const violations = await page.evaluate(async ()=>{
    const {axe} = window as unknown as {axe:{run:(el:Document,opt:object)=>Promise<AxeResults>}};
    const result = await axe.run(document,{runOnly:{
      type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa","best-practice"],
    }});
    return result.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,examples:v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])}));
  });
  expect(violations, path).toEqual([]);
}

for (const dark of [true, false]) {
  test(`포스터·상세 페이지·대화 상자 등 24개 상태의 접근성 · ${dark ? "모바일 다크" : "데스크톱 기본"}`, async ({page}) => {
    test.setTimeout(120000);
    await page.setViewportSize({width:dark ? 390 : 1280, height:844});
    if (dark) await page.addInitScript(() => localStorage.setItem("shiwoo-theme","dark"));
    const paths = [
      "/", ...["type","notes","ask","design","build"].map(view => "/inside/?view=" + view),
      "/inside/#note-meeting", "/projects/?q=Kgraph", "/executive/", "/curiosity/",
      ...cases.map(slug => "/projects/" + slug + "/"),
      ...cases.map(slug => "/inside/?case=" + slug + "#work"),
    ];
    for (const path of paths) {
      await test.step(path, async () => {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        if (path.includes("case=")) await expect(page.locator(".case-reader")).toBeVisible();
        if (dark) await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
        await checkAccessibility(page,path);
      });
    }
  });
}

test("모든 표지에 서로 다른 그림이 있고 화면 밖과 일시정지 중에는 재생하지 않음", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/inside/#work");
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
  const cards = page.locator(".project.listing");
  await expect(cards).toHaveCount(28);
  await expect(page.locator(".project .art:empty")).toHaveCount(0);
  const shapes = await cards.locator(":scope > .project-link .art").evaluateAll(svgs => svgs.map(svg => svg.innerHTML.replace(/\s+/g, " ")));
  expect(new Set(shapes).size).toBe(28);
  for (let i = 0; i < 28; i += 5) {
    await cards.nth(i).evaluate(card => card.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect.poll(() => cards.evaluateAll((elements, start) =>
      elements.slice(start, start + 5).filter(card => !card.querySelector(".art")!.getAnimations({subtree:true})
        .some(animation => animation.playState === "running" && animation.effect?.getTiming().iterations === Infinity))
        .map(card => card.querySelector("h3")?.textContent), i)).toEqual([]);
  }
  const playing = () => page.locator(".project .art").evaluateAll(svgs =>
    svgs.filter(svg => svg.getAnimations({subtree:true}).length > 0).length);
  expect(await playing()).toBeLessThan(28);
  await page.locator(".gallery-motion").click();
  await expect.poll(playing).toBe(0);
  await page.reload();
  await expect(page.locator(".gallery-motion")).toHaveAttribute("aria-pressed", "true");
  expect(await playing()).toBe(0);
});

test("표지 스크립트의 요청이 실패해도 정적 그림과 상세 설명이 남음", async ({page,request}) => {
  let blocked = 0;
  await page.route("**/scripts/card-art.*.js", route => {
    blocked++;
    return route.abort();
  });
  await page.goto("/projects/?q=Kpick");
  const cover = page.locator(".project.listing:not([hidden]) > .project-link .art");
  await expect.poll(() => blocked).toBe(1);
  await expect(cover).toHaveCSS("background-image", /cards\/web-pick\.svg/);
  const sources = await page.locator("[data-drawing]").evaluateAll(elements => elements.map(el =>
    getComputedStyle(el).getPropertyValue("--still").match(/\/images\/cards\/[\w-]+\.svg/)?.[0]));
  expect(new Set(sources).size).toBe(28 - cases.length);
  for (const path of sources) {
    const response = await request.get(path!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/svg+xml");
    expect(await response.text()).toContain('viewBox="0 0 640 358"');
  }
  await page.locator(".project.listing:not([hidden]) > summary").click();
  await expect(page.locator("details[open] p")).toBeVisible();
});

test("키보드로 긴 카드 영역을 건너뛰며, 모션은 직접 재생할 때만 켜짐", async ({ page }) => {
  await page.goto("/inside/#work");
  const button = page.locator(".gallery-motion");
  await button.focus();
  const running = () => page.locator(".project.in-view .art").evaluateAll(art =>
    art.reduce((n, svg) => n + svg.getAnimations({subtree:true}).length, 0));
  expect(await running()).toBe(0);
  await button.press("Enter");
  await expect.poll(running).toBeGreaterThan(0);
  await page.keyboard.press("Tab");
  await expect(page.locator(".gallery-skip")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#gallery-end")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".project-link:focus")).toHaveCount(0);
  await expect(page.locator("main :focus")).toHaveCount(1);
});

test("느린 연결에서 정적 그림을 먼저 표시하고 모션 코드를 받으면 교체함", async ({page}) => {
  let resume!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/scripts/card-art.*.js", async route => {
    await gate;
    await route.continue();
  });
  await page.goto("/projects/?q=Kpick", {waitUntil:"domcontentloaded"});
  const cover = page.locator(".project.listing:not([hidden]) > .project-link .art");
  try {
    await expect(cover).toHaveCSS("background-image", /cards\/web-pick\.svg/);
  } finally {
    resume();
  }
  await expect.poll(() => cover.evaluate(svg=>svg.childElementCount)).toBeGreaterThan(0);
  await expect(cover).not.toHaveCSS("background-image", /cards\/web-pick\.svg/);
});

test("헤더 언어 6개를 바꿔도 메뉴와 자기소개가 유지되고 목록에도 선택이 이어짐", async ({page}) => {
  await page.goto("/inside/#about");
  const picker = page.locator(".language select");
  await expect(page.locator("#expertise-title")).toHaveText("How I Work.");
  for (const [code, name, approach] of [
    ["ko","소개","일하는 방식"],["ja","紹介","仕事の進め方"],["zh-CN","关于","工作方式"],
    ["de","Profil","Arbeitsweise"],["es","Perfil","Cómo trabajo"],["en","About","How I Work"],
  ]) {
    await picker.selectOption(code);
    await expect(page.locator('#site-nav [href="#about"]')).toHaveText(name);
    await expect(page.locator('#site-nav [href="#expertise"]')).toHaveText(approach);
    await expect(page.locator(".greeting")).toHaveAttribute("lang", code);
    const tags = page.locator(".profile-tags span");
    await expect(tags).toHaveCount(5);
    await expect(page.locator(`.profile-tags span[lang="${code}"]`)).toHaveCount(5);
    expect((await tags.allTextContents()).every(tag => /^#\S+$/.test(tag))).toBe(true);
    if (code === "ko") await expect(tags).toHaveText(["#지적호기심","#자동화","#실험","#자전거","#등산"]);
    else expect((await tags.allTextContents()).some(tag => /[가-힣]/.test(tag))).toBe(false);
    for (const width of [320,741,1440]) {
      await page.setViewportSize({width, height:820});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
  await page.goto("/projects/?q=WebDemos");
  await expect(picker).toHaveValue("en");
  await expect(page.locator(".filters [data-filter=all]")).toHaveText("All");
  await expect(page.locator(".listing:not([hidden]) h2")).toHaveText("WebDemos");
  await expect(page.locator('[data-drawing="web-demos"]')).toBeVisible();
  await picker.selectOption("ko");
  await expect(page.locator(".filters [data-filter=all]")).toHaveText("전체");
});

test("퀵메뉴에서 디지털 명함을 저장하고 닫으면 원래 버튼으로 돌아감", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:390,height:844});
  await page.goto("/inside/");
  await page.locator("#about").evaluate(el => el.scrollIntoView({behavior:"instant"}));
  await page.locator(".quick-toggle").click();
  await page.locator(".quick-menu [data-card]").click();
  await expect(page.locator("#seoul-time")).toHaveText(/^\d{2}:\d{2}$/);
  const dialog = page.locator(".namecard");
  await expect(dialog).toBeVisible();
  await checkAccessibility(page, "명함");
  const file = page.waitForEvent("download");
  await dialog.locator(".save-contact").click();
  const downloaded = await file;
  const text = await (await import("node:fs/promises")).readFile(await downloaded.path(), "utf8");
  expect(text).toContain("FN:Shiwoo Min\r\n");
  expect(text).toContain("EMAIL:artiordex@gmail.com\r\n");
  await page.keyboard.press("Escape");
  await expect(page.locator(".quick-toggle")).toBeFocused();
  await page.locator("#about").scrollIntoViewIfNeeded();
  await page.locator(".quick-toggle").click();
  await page.locator(".quick-menu [data-card]").click();
  await expect(dialog).toBeVisible();
  await dialog.locator("form button").click();
  await expect(page.locator(".quick-toggle")).toBeFocused();
  const mail = new URL((await page.locator(".quick-menu [data-coffee]").getAttribute("href"))!);
  expect(mail.protocol).toBe("mailto:");
  expect(mail.searchParams.get("subject")).toBe("커피챗");
});

test("GitHub 공개 활동은 요청 시에만 불러오며 실패 후 재시도와 빈 결과를 지원함", async ({page}) => {
  let calls = 0;
  await page.route("https://api.github.com/**", route => {
    calls++;
    const days = calls === 2 ? [0, 1, 27, 28] : [];
    return route.fulfill({status: calls === 1 ? 503 : 200,
      headers:{"access-control-allow-origin":"*"},
      json:days.map(day => ({created_at:new Date(Date.now()-day*86400000).toISOString()}))});
  });
  await page.goto("/");
  await page.locator("footer").evaluate(el => el.scrollIntoView({behavior:"instant"}));
  await page.locator(".quick-menu [data-card]").click();
  const button = page.locator("#load-activity");
  const status = page.locator("#activity p");
  expect(calls).toBe(0);
  await button.click();
  await expect(status).toContainText("다시 시도");
  await button.click();
  await expect(status).toContainText("활동 3건");
  await expect(page.locator("#activity li")).toHaveCount(28);
  await page.keyboard.press("Escape");
  await page.locator(".language select").selectOption("en");
  await page.locator(".quick-menu [data-card]").click();
  await expect(status).toContainText("3 events");
  await button.click();
  await expect(status).toContainText("0 events");
  await expect(page.locator("#activity ol")).toBeHidden();
});

test("기분 툴팁은 마우스와 키보드로 확인하고 Escape로 닫음", async ({page}) => {
  await page.goto("/inside/");
  const avatar = page.locator(".status-avatar");
  const tip = page.getByRole("tooltip");
  await avatar.hover();
  await expect(tip).toBeVisible();
  await tip.hover();
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await avatar.focus();
  await expect(tip).toBeVisible();
  await avatar.click();
  await expect(tip).toBeVisible();
  await expect(page.locator("dialog[open], :popover-open")).toHaveCount(0);
});

test("서울 자정에 열린 말풍선과 표정이 함께 바뀌고 언어 선택을 따름", async ({page}) => {
  await page.clock.install({time: new Date("2026-12-27T14:59:40Z")});
  await page.goto("/inside/");
  await page.locator(".status-avatar").hover();
  const tip = page.locator("#mood-tip");
  const face = page.locator(".mood-emoji path").first();
  const before = await face.getAttribute("d");
  await expect(tip).toHaveText("알람 맞추고 한 주를 닫아요.");
  await page.clock.fastForward(21000);
  await expect(tip).toHaveText("꿈에선 아직 일요일이에요.");
  await expect(face).not.toHaveAttribute("d", before!);
  await page.locator(".language select").selectOption("en");
  await expect(tip).toHaveText("Still dreaming of Sunday…");
});

test("참새 사진만 기울고 작은 기분 표시는 제자리를 유지함", async ({page}) => {
  await page.goto("/inside/");
  const logo = page.locator(".status-avatar");
  const badge = logo.locator(".mood-emoji");
  const angle = () => logo.locator("span").evaluate(el => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI);
  });
  for (const width of [320, 390, 1440]) {
    await page.mouse.move(0, 0);
    await page.setViewportSize({width, height:800});
    await expect.poll(angle).toBe(-6);
    const before = await badge.boundingBox();
    expect(before!.width).toBeLessThanOrEqual(14);
    await logo.hover();
    await expect.poll(angle).toBe(-25);
    expect(await badge.boundingBox()).toEqual(before);
  }
});

test("헤더 이름의 물결은 한 번만 지나가고 동작 줄이기에서는 멈춤", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/inside/");
  const name = page.locator(".brand-name");
  await expect(name).toHaveText("Shiwoo Min");
  await name.hover();
  const waves = await name.evaluate(el => el.getAnimations({subtree:true})
    .filter(a => a instanceof CSSAnimation && a.animationName === "brand-wave")
    .map(a => a.effect!.getTiming().delay));
  expect(waves).toEqual([0,42,84,126,168,210,252,294,336]);
  await expect.poll(() => name.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
  await page.mouse.move(0, 0);
  await page.evaluate(() => { document.documentElement.dataset.motion = "off"; });
  await name.hover();
  await expect(name.locator("span").first()).toHaveCSS("animation-name", "brand-wave");
  await page.emulateMedia({reducedMotion:"reduce"});
  await name.hover();
  await expect(name.locator("span").first()).toHaveCSS("animation-name", "none");
});

test("소개와 포트폴리오 제목은 히어로 정지 후에도 첫 진입에 한 번만 재생함", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.setViewportSize({width:1280,height:720});
  await page.goto("/inside/");
  await page.evaluate(() => { document.documentElement.dataset.motion = "off"; });
  for (const id of ["about-title", "work-title"]) {
    const title = page.locator("#" + id);
    const reveal = () => title.evaluate(el => el.scrollIntoView({behavior:"instant", block:"center"}));
    const count = () => title.evaluate(el => el.getAnimations({subtree:true}).filter(a => a.id.startsWith("title-")).length);
    await reveal();
    await expect.poll(count).toBe(2);
    await expect.poll(count).toBe(0);
    await page.evaluate(() => window.scrollTo({top:0, behavior:"instant"}));
    await reveal();
    expect(await count()).toBe(0);
  }
});

test("브라우저 제목과 작업·일상 페이지 이동 및 복귀", async ({page})=>{
  await page.goto("/inside/#method");
  await expect(page).toHaveTitle("Shiwoo Min.");
  for (const [key,count] of [["work",4],["life",2]] as const) {
    const link=page.locator("#journal-"+key+" a");
    await expect(link).toContainText("Page");
    await link.click();
    await expect(page).toHaveURL(new RegExp("/journal/"+key+"/$"));
    await expect(page.locator("main article")).toHaveCount(count);
    await page.reload();
    await page.locator("footer a").first().click();
    await expect(page.locator("#method")).toBeInViewport();
  }
});
