/*
파일명: motion.spec.ts
경로: tests/motion.spec.ts
목적: 다섯 장면의 시간축, 주간 보고서 자동화 과정과 책상 배선의 화면 좌표를 검증함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-30
*/
import { expect, test } from "@playwright/test";

declare global {
  interface Window { frameAt: (time: number) => void; }
}

function installTimeline() {
  let time = 0, id = 0;
  const callbacks = new Map<number, FrameRequestCallback>();
  window.requestAnimationFrame = callback => {
    callbacks.set(++id, callback);
    return id;
  };
  window.cancelAnimationFrame = key => { callbacks.delete(key); };
  // 제작 장면에는 프레임이 늦는 상황을 섞어 재생 시간이 늘어나지 않는지 확인함
  window.frameAt = target => {
    do {
      time = Math.min(time + (time >= 23000 ? 125 : 50), target);
      const batch = [...callbacks.values()];
      callbacks.clear();
      for (const fn of batch) fn(time + 1);
    } while (time < target);
  };
}

test("책장을 세울 때도 활자가 뒤집히지 않고 마지막 인쇄와 확대 제목은 한 번만 표시됨", async ({page})=>{
  await page.addInitScript(installTimeline);
  await page.goto("/inside/", {waitUntil:"networkidle"});
  const samples = await page.evaluate(() => {
    window.frameAt(0);
    const drawing = document.getElementById("leaf-drawing")!;
    const tiles = [...document.querySelectorAll<SVGUseElement>('#turning-leaf use[href="#leaf-drawing"]')];
    // 투영의 행렬식이 음수이면 이웃 조각 위로 활자가 반전되어 겹침
    return [11920, 15600].map(mid => {
      let minimumArea = Infinity, curvature = 0;
      const faces = new Set<string>();
      for (let delta = -600; delta <= 600; delta += 20) {
        window.frameAt(mid + delta);
        if (drawing.style.opacity === "0") continue;
        faces.add(drawing.getAttribute("href")!);
        const angles = tiles.map(tile => {
          const {a,b,c,d} = tile.transform.baseVal.getItem(0).matrix;
          minimumArea = Math.min(minimumArea, a*d - b*c);
          return Math.atan2(b,a);
        });
        if (delta === 380) curvature = Math.max(...angles) - Math.min(...angles);
      }
      return {minimumArea, curvature, faces: [...faces]};
    });
  });
  expect(samples.map(sample=>sample.faces)).toEqual([["#page-plan","#ink-sketch"],["#page-sketch","#page-question"]]);
  for(const sample of samples) {
    expect(sample.minimumArea).toBeGreaterThan(0);
    expect(sample.curvature).toBeGreaterThan(.2);
  }
  for (const time of [16200, 16400, 16980, 17000, 17020]) {
    await page.evaluate(ms => window.frameAt(ms),time);
    await expect(page.locator("#pen-why")).toHaveCSS("opacity","0");
    await expect(page.locator("#pen-if")).toHaveCSS("opacity","1");
    const visible = await page.evaluate(() => {
      const on = (id: string) => getComputedStyle(document.getElementById(id)!).opacity === "1";
      const printed = (id: string) => on(id) && document.getElementById(id)!.getAttribute("href") === "#page-question";
      return [on("turning-leaf") && printed("leaf-drawing"), printed("left-ink"), on("thought-space")];
    });
    expect(visible).toEqual([time < 16380, time >= 16380 && time < 17000, time >= 17000]);
  }
});

test("하나의 시간축에서 다섯 장면을 거쳐 서명에 멈추고 다시 시작함", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(installTimeline);
  await page.goto("/inside/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const seek = (ms: number) => page.evaluate(t => window.frameAt(t), ms);
  const scene = page.locator("[data-edition][aria-pressed=true]");
  await seek(0);
  await seek(5900);
  await expect(scene).toHaveAttribute("data-edition", "type");
  await expect(page.locator(".paper-link")).toHaveAttribute("aria-label", "노트 펼치기");
  await seek(7340);
  await expect(scene).toHaveAttribute("data-edition", "notes");
  for (const [time, spread] of [[9200,"plan"], [10900,"plan"], [13200,"sketch"], [14700,"sketch"]] as const) {
    await seek(time);
    await expect(page.locator("#left-ink")).toHaveAttribute("href", "#ink-" + spread);
    await expect(page.locator("#right-ink")).toHaveAttribute("href", "#page-" + spread);
  }
  await seek(15770);
  await expect(page.locator("#turning-leaf")).toHaveCSS("opacity", "1");
  await expect(scene).toHaveAttribute("data-edition", "notes");
  await expect(page.locator("#desk-camera")).toHaveCSS("opacity", "1");
  const mouse = page.locator("#desk-mouse");
  const start = await mouse.getAttribute("transform");
  await seek(16700);
  await expect(page.locator("#letters")).toHaveCSS("opacity","0");
  await expect(page.locator("#leaders")).toHaveCSS("opacity","0");
  await seek(17100);
  await expect(page.locator("#turning-leaf")).toHaveCSS("opacity", "0");
  await expect(mouse).not.toHaveAttribute("transform", start!);
  const pen = page.locator("#pen-word");
  const width = await pen.evaluate(node => node.getBoundingClientRect().width);
  await seek(18200);
  const closeup = await pen.evaluate(node => node.getBoundingClientRect().width);
  expect(closeup).toBeGreaterThan(width * 2);
  await expect(page.locator("#desk-camera")).toHaveCSS("opacity","1");
  await seek(18900);
  expect(await pen.evaluate(node => node.getBoundingClientRect().width)).toBeCloseTo(closeup, 0);
  await expect(page.locator("#what-if")).toHaveText("What if?");
  for (const [ms, label, x] of [[19550, "W", "45"], [19700, "Wh", "77"],
    [19850, "Why", "110"], [20000, "Why?", "134"]] as const) {
    await seek(ms);
    await expect(page.locator("#what-if")).toHaveText(label);
    await expect(page.locator("#type-caret")).toHaveAttribute("x", x);
    await expect(page.locator("#type-caret")).toHaveCSS("opacity", "1");
  }
  await seek(20900);
  await expect(page.locator("#type-caret")).toHaveCSS("opacity", "0");
  await expect(scene).toHaveAttribute("data-edition", "ask");
  await expect(page.locator("#what-if")).toHaveText("Why?");
  await expect(page.locator("#pen-why")).toHaveCSS("opacity", "1");
  expect(await pen.evaluate(node => node.getBoundingClientRect().bottom <
    document.querySelector("#idea-question")!.getBoundingClientRect().top)).toBe(true);
  await seek(23000);
  const question = page.locator('#study[data-step="question"]');
  await expect(question).toHaveAttribute("data-step", "question");
  await seek(24550);
  await expect(question.locator("#client-question")).toContainText("혹시 이런 것도 자동으로 되나요?");
  for (const ms of [24600,25200,25800,26100]) {
    await seek(ms);
    expect(await page.evaluate(() => {
      const pointer = document.querySelector("#pen-pointer path:nth-of-type(2)")!.getBoundingClientRect();
      return ["#client-question","#client-followup"].every(id => {
        const text=document.querySelector(id)!.getBoundingClientRect();
        return text.right < pointer.left || text.bottom < pointer.top || text.top > pointer.bottom;
      });
    })).toBe(true);
  }
  await seek(26700);
  await expect(question.locator("#client-followup")).toContainText("된다면, 어디까지 가능할까요?");
  await expect.poll(() => page.locator("#how-far").evaluate(element =>
    Number.parseFloat(getComputedStyle(element).strokeDashoffset),
  )).toBe(0);

  const checkClick = async (ms: number) => {
    await seek(ms);
    const click = await page.evaluate(() => {
      const cursor = document.querySelector("#click-ring")!;
      const point = cursor.getBoundingClientRect();
      const button = document.querySelector("#study-button rect")!.getBoundingClientRect();
      return [Number(getComputedStyle(cursor).opacity),
        (point.x + point.width / 2 - button.x) / button.width,
        (point.y + point.height / 2 - button.y) / button.height];
    });
    await expect(page.locator("#study-confirm")).toHaveCSS("opacity","1");
    expect(click[0]).toBeGreaterThan(.8);
    expect(click[1]).toBeCloseTo(.82, 1);
    expect(click[2]).toBeCloseTo(.5, 1);
    await expect(page.locator("#pen-pointer")).toHaveCSS("opacity", "1");
  };
  await checkClick(27050);
  await seek(29150);
  const flow = page.locator('#study[data-step="flow"]');
  await expect(flow).toContainText("복잡함을 단순하게.");
  for (const part of ["수집", "정리", "보고"]) await expect(flow).toContainText(part);

  await checkClick(29438);
  await seek(31700);
  const rules = page.locator('#study[data-step="rules"]');
  await expect(rules).toContainText("모호함을 명확하게.");
  for (const detail of ["5개 기관", "신규 자료만", "매주 월요일", "09:00"]) await expect(rules).toContainText(detail);

  await checkClick(32320);
  await expect(page.locator("#study-button")).toHaveCSS("opacity", "1");
  expect(await page.locator("#click-ring").evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(.8);
  await seek(33800);
  await expect(page.locator("#pen-pointer")).toHaveCSS("opacity", "1");
  const run = page.locator('#study[data-step="run"]');
  await expect(run).toContainText("생각을 실행으로.");

  await checkClick(34000);
  await seek(36250);
  const repeat = page.locator('#study[data-step="repeat"]');
  await expect(repeat).toContainText("주간 보고서 완성");
  await expect(page.locator("#completion-dot")).toHaveCSS("opacity", "1");
  await expect(page.locator("#pen-pointer")).toHaveCSS("opacity", "0");

  await checkClick(36665);
  await seek(37050);
  await expect(scene).toHaveAttribute("data-edition", "build");
  const ball = async (ms: number) => {
    await seek(ms);
    return (await page.locator("#completion-dot circle").boundingBox())!;
  };
  const wall = await ball(37580);
  expect(wall.height).toBeGreaterThan(wall.width);
  const floor = await ball(38320);
  expect(floor.x).toBeLessThan(wall.x);
  expect(floor.width).toBeGreaterThan(floor.height);
  const heights = [];
  for (const ms of [38660, 39210, 39545, 39745]) {
    const peak = await ball(ms);
    heights.push(floor.y + floor.height - peak.y - peak.height);
  }
  expect(heights[3]).toBeGreaterThan(0);
  for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeLessThan(heights[i - 1]);
  await seek(39900);
  await expect(page.locator(".motion-toggle.finished")).toHaveCount(0);
  await seek(40000);
  await expect(scene).toHaveAttribute("data-edition", "build");
  await expect(page.locator(".signoff")).toBeVisible();
  await expect(page.locator("#signature")).toHaveCSS("opacity", "1");
  const end = await page.locator("#identity").innerHTML();
  await seek(40500);
  expect(await page.locator("#identity").innerHTML()).toBe(end);
  const button = (await page.locator(".motion-toggle.finished").boundingBox())!;
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
  await seek(40600);
  await expect(scene).toHaveAttribute("data-edition", "type");
  await expect(page.locator(".signoff")).toBeHidden();
  await expect(page.locator("#pen-why")).toHaveCSS("opacity","0");
  await expect(page.locator("#pen-if")).toHaveCSS("opacity","1");
  expect(errors).toEqual([]);
});

test("동작 줄이기에서 네 번째 장면을 직접 넘기고 화면 회전 후에도 버튼 위치가 일치함", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/inside/?view=design");
  const action = page.locator(".study-switch");
  const question = page.locator('#study[data-step="question"]');
  await expect(question).toContainText("혹시 이런 것도 자동으로 되나요?");
  for (const [width, height] of [[1440,900],[390,844],[844,390],[320,680]]) {
    await page.setViewportSize({ width, height });
    await expect(action).toBeVisible();
    await expect.poll(async () => page.evaluate(() => {
      const [target, art] = [".study-switch","#study-button rect"].map(sel => document.querySelector(sel)!.getBoundingClientRect());
      return Math.max(...(["x","y","width","height"] as const).map(key => Math.abs(art[key] - target[key])));
    })).toBeLessThan(3);
    await action.press("Enter");
    const flow = page.locator('#study[data-step="flow"]');
    await expect(flow).toContainText("복잡함을 단순하게.");
    await action.press("Enter");
    await expect(page.locator('#study[data-step="rules"]')).toContainText("모호함을 명확하게.");
    await action.press("Enter");
    await expect(page.locator('#study[data-step="run"]')).toContainText("생각을 실행으로.");
    await action.press("Enter");
    await expect(page.locator('#study[data-step="repeat"]')).toContainText("주간 보고서 완성");
    await action.press("Enter");
    await expect(question).toContainText("혹시 이런 것도 자동으로 되나요?");
  }
});

for (const [width, height] of [[1402,1122],[430,932]]) {
  test(`책상 허브에서 노트북과 두 모니터의 뒷면까지 선을 연결함 · ${width}px`, async ({ page }) => {
    await page.setViewportSize({width, height});
    await page.goto("/inside/?view=notes");
    await expect(page.locator("#desk-camera")).toHaveCSS("opacity", "1");
    const result = await page.evaluate(() => {
      const get = (id:string) => document.querySelector<SVGGraphicsElement>("#" + id)!;
      const base = get("pages").getScreenCTM()!.inverse();
      const point = (el: SVGGraphicsElement, x: number, y: number) => {
        const p = new DOMPoint(x, y).matrixTransform(base.multiply(el.getScreenCTM()!));
        return [p.x, p.y];
      };
      const hub = get("usb-hub"), box = hub.getBBox();
      const bounds = [
        ...point(hub, box.x, box.y),
        ...point(hub, box.x + box.width, box.y + box.height),
      ];
      const art = get("desk-art");
      const before = (el: Element, next:Element) => Boolean(el.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING);
      const leads = ["mac-to-hub", "hub-to-slide", "hub-to-code"].map(id => {
        const path = get(id) as SVGPathElement;
        const length = path.getTotalLength();
        const [start,end] = [0, length].map(s => {
          const p = path.getPointAtLength(s);
          return point(path, p.x, p.y);
        });
        return {start, end, length};
      });
      return {bounds, leads, layers: before(get("signal-leads"), art) && before(art, hub)};
    });
    const targets = [[34,281,474,676],[389,231,1031,592],[1029,65,1364,647]];
    const inside = ([x,y]:number[],[left,top,right,bottom]:number[]) =>
      x >= left - 8 && x <= right + 8 && y >= top - 8 && y <= bottom + 8;
    const [left,top,right,bottom] = result.bounds;
    expect(inside([(left+right)/2, (top+bottom)/2], [185,674,366,722])).toBe(true);
    expect(result.layers).toBe(true);
    result.leads.forEach(({start,end,length}, i) => {
      expect(length).toBeGreaterThan(80);
      expect(inside(start, result.bounds)).toBe(true);
      expect(inside(end, targets[i])).toBe(true);
    });
    for (const name of ["Designer", "Consultant", "Founder", "Developer"]) {
      const role = page.getByRole("button",{name,exact:true});
      await role.click();
      await expect(role).toHaveAttribute("aria-pressed","true");
    }
  });
}

test("프로젝트를 읽는 중에는 포스터가 멈추고 첫 화면으로 돌아오면 이어서 재생함", async ({page}) => {
  await page.goto("/inside/?case=insight");
  await expect(page.locator("#reader-title")).toBeFocused();
  const positions = () => page.evaluate(async () => {
    const timeline = document.querySelector<HTMLElement>(".editions")!;
    const samples = [];
    for (let n=0; n<8; n++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      samples.push(timeline.style.getPropertyValue("--read"));
    }
    return new Set(samples).size;
  });
  expect(await positions()).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.locator('.project-link[href="/projects/insight/"]')).toBeFocused();
  expect(await positions()).toBe(1);
  await page.evaluate(() => window.scrollTo({ top:0, behavior:"instant" }));
  await expect.poll(positions).toBeGreaterThan(1);
  await expect(page.locator("html")).toHaveAttribute("data-motion","on");
});

test("Inside 재방문은 이전 정지 설정과 무관하게 재생하며 다시 멈출 수 있음", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.addInitScript(() => localStorage.setItem("shiwoo-motion","off"));
  await page.goto("/inside/#top");
  await expect(page.locator(".hero .continue")).toHaveCount(0);
  const progress = () => page.locator(".editions").evaluate(el => Number((el as HTMLElement).style.getPropertyValue("--read")));
  await expect.poll(progress).toBeGreaterThan(0);
  await page.locator(".motion-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-motion","off");
  await page.reload();
  await expect.poll(progress).toBeGreaterThan(0);
});

test("장면을 바꾸지 않고 히어로의 화면과 자막, 조작 문구를 여섯 언어로 전환함",async ({page})=>{
  await page.goto("/inside/?view=design");
  for(const lang of ["en","ja","zh-CN","de","es","ko"]){
    await page.locator(".language select").selectOption(lang);
    await expect(page.locator(".hero")).toHaveAttribute("lang",lang);
    await expect(page.locator("[data-edition=design]")).toHaveAttribute("aria-pressed","true");
    for(const sel of [".statement","#client-question","#study-cta","#idea-question","#report-status"]){
      const text=await page.locator(sel).textContent();
      expect(!!text && /[가-힣]/.test(text)).toBe(lang==="ko");
    }
  }
});

test("About 부엉이는 눈동자를 찌그러뜨리지 않고 양쪽 끝깃으로 차례로 키를 누름", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/inside/#about");
  const owl = page.locator("#profile-portrait");
  await expect(owl.locator(".owl-blink")).toHaveCSS("visibility","visible");
  const result = await owl.evaluate(svg => {
    const motions = svg.getAnimations({subtree:true});
    const at = (time:number) => {
      for (const motion of motions) {
        motion.pause();
        motion.currentTime = time;
      }
    };
    const part = (selector:string) => svg.querySelector<SVGGraphicsElement>(selector)!;
    // 하판의 비스듬한 키 중심을 각 날개의 원화 좌표로 옮겨 화면 배율과 무관하게 비교함
    const distance = (edge:string,key:string) => {
      const path = svg.querySelector<SVGPathElement>(edge)!;
      const box = part(key).getBoundingClientRect();
      const center = new DOMPoint(box.x+box.width/2,box.y+box.height/2)
        .matrixTransform(path.getScreenCTM()!.inverse());
      const length = path.getTotalLength();
      let gap = Infinity;
      for(let n=0;n<=length;n++) {
        const point = path.getPointAtLength(n);
        gap = Math.min(gap, Math.hypot(point.x-center.x, point.y-center.y));
      }
      return gap;
    };
    const taps = [160,360,560,760].map(time => {
      at(time);
      return [distance(".owl-left path:first-child",".key-left"),distance(".owl-right path:first-child",".key-right")];
    });
    const lids = [0,1560,3640,6840].map(time => {
      at(time);
      const eye = part(".owl-eyes circle").getBoundingClientRect();
      const top = part(".owl-top-lid").getScreenCTM()!;
      const bottom = part(".owl-bottom-lid").getScreenCTM()!;
      return {ratio:eye.width/eye.height, gap:Math.abs(top.f-bottom.f)};
    });
    at(5040);
    const jaw = part(".owl-jaw"), head = part(".owl-head");
    const tip = jaw.getBBox();
    const local = head.getScreenCTM()!.inverse().multiply(jaw.getScreenCTM()!);
    const chin = part(".owl-head > path:not([fill])").getBBox();
    const end = new DOMPoint(tip.x+tip.width/2,tip.y+tip.height).matrixTransform(local);
    // 한 날개는 같은 좌표계에서 회전하므로 각 안쪽 면이 바깥 면 안에 드는지 원화에서 확인함
    const layers = [".owl-left", ".owl-right"].map(selector => {
      const paths = [...svg.querySelectorAll<SVGPathElement>(selector + " > path")];
      return paths.slice(1).map((inner, i) => {
        const length = inner.getTotalLength();
        for (let n = 0; n <= 80; n++) {
          if (!paths[i].isPointInFill(inner.getPointAtLength(length * n / 80))) return false;
        }
        return true;
      });
    });
    return {taps,lids,layers,clearance:chin.y+chin.height-end.y};
  });
  expect(result.layers).toEqual([[true], [true,true]]);
  result.taps.forEach((pair,i) => {
    expect(pair[i%2]).toBeLessThan(3);
    expect(pair[1-i%2]).toBeGreaterThan(5);
  });
  expect(result.lids[0].gap).toBeGreaterThan(0);
  for (const lid of result.lids.slice(1)) {
    expect(lid.gap).toBeLessThan(.1);
    expect(lid.ratio).toBeCloseTo(1,2);
  }
  // 턱과 아랫부리의 외곽선 반두께를 합한 4단위보다 넓게 열어 흰 여백을 남김
  expect(result.clearance).toBeGreaterThan(4);
  expect(result.clearance).toBeLessThan(8);
});

test("전문 분야의 세 편은 선택할 때만 받아 한 편씩 재생하고 마지막에 표지로 복귀함", async ({page})=>{
  const media: string[] = [];
  page.on("request", request=>{
    if (/\/media\/.*\.(mp4|webm|mp3)$/.test(request.url())) media.push(request.url());
  });
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/inside/#expertise");
  const buttons = page.locator("#expertise .skill-play");
  const videos = buttons.locator("video");
  await expect(buttons).toHaveCount(3);
  await expect(page.locator("#expertise a, #expertise .skill-toggle")).toHaveCount(0);
  await expect(page.locator(".skill-stage h3")).toHaveText(["나를 소개합니다","생각하는 방식","내가 믿는 가치"]);
  await expect(page.locator(".skill-caption h4")).toHaveText(["배움과 기술적 탐구","문제 정의와 검증","기술의 접근성과 사회적 가치"]);
  expect(media).toEqual([]);
  await expect(videos.locator("source")).toHaveCount(0);

  for (const [i,file] of ["design","strategy","technology"].entries()) {
    const player = videos.nth(i);
    const button = buttons.nth(i);
    await expect(player).toHaveAttribute("poster", `/media/${file}.webp`);
    if (i===0) await button.click();
    else await button.press("Enter");
    await expect(button).toHaveAccessibleName(/일시정지/);
    await expect(button).toHaveAttribute("aria-expanded","true");
    await expect(page.locator(".skill-stage.is-current")).toHaveCount(1);
    await expect(page.locator(".skill-still,.skill-departing")).toHaveCount(0);
    await expect(page.locator(".skill-caption:visible")).toHaveCount(0);
    await expect(videos.locator("source")).toHaveCount(2);
    const rects = await buttons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
    const small = rects.filter((_,n)=>i!==n);
    expect(rects[i].width).toBeGreaterThan(small[0].width*2);
    expect(small[0].left).toBeGreaterThan(rects[i].right);
    expect(small[1].left).toBeCloseTo(small[0].left,0);
    expect(small[1].top).toBeGreaterThan(small[0].bottom);
    await expect.poll(()=>player.evaluate((video:HTMLVideoElement)=>video.currentTime)).toBeGreaterThan(.1);
    expect(media.some(url=>url.includes(`/media/${file}.`))).toBe(true);
    const voice=page.locator(".skill-show audio");
    await expect(voice).toHaveCount(1);
    await expect(voice).toHaveAttribute("src",`/media/${file}-ko.mp3`);
    await expect.poll(()=>voice.evaluate((el:HTMLAudioElement)=>el.currentTime)).toBeGreaterThan(.1);
    expect(media.some(url=>url.endsWith(`/media/${file}-ko.mp3`))).toBe(true);
    expect(await player.evaluate((video:HTMLVideoElement)=>[video.muted,video.playsInline,video.duration])).toEqual([true,true,33]);
    expect(await videos.evaluateAll(items=>items.map(video=>(video as HTMLVideoElement).paused)))
      .toEqual([0,1,2].map(index=>index!==i));
    if (i===0) {
      await page.getByRole("button",{name:"음소거",exact:true}).click();
      await expect(voice).toHaveJSProperty("muted",true);
      await button.press("Space");
      await expect(button).toHaveAccessibleName(/재생/);
      await expect(voice).toHaveJSProperty("paused",true);
      await page.getByRole("button",{name:"소리 켜기",exact:true}).click();
      await expect(voice).toHaveJSProperty("muted",false);
      const stopped = await player.evaluate((video:HTMLVideoElement)=>video.currentTime);
      await button.press("Space");
      await expect.poll(()=>player.evaluate((video:HTMLVideoElement)=>video.currentTime)).toBeGreaterThan(stopped);
    }
  }
  await videos.last().evaluate((video:HTMLVideoElement)=>{ video.currentTime=29.8; });
  await expect(page.locator(".is-current .skill-subtitle")).toHaveText("제가 만들고 싶은 변화입니다.");
  await videos.last().evaluate((video:HTMLVideoElement)=>{ video.currentTime=video.duration-.25; });
  await expect(videos.last().locator("source")).toHaveCount(0);
  await expect(page.locator(".skill-caption:visible")).toHaveCount(3);
  await expect(page.locator(".skill-close")).toHaveCount(0);
  await expect(page.locator(".skill-show audio")).toHaveCount(0);
  await expect(buttons.last()).toHaveAccessibleName(/재생/);
  await buttons.last().click();
  await expect.poll(()=>videos.last().evaluate((video:HTMLVideoElement)=>video.currentTime)).toBeGreaterThan(.1);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await expect(videos.locator("source")).toHaveCount(0);
  await expect(page).toHaveURL(/inside\/#expertise$/);
});

for (const index of [0,1,2]) {
  test(`영상 ${index+1} 선택부터 자연 종료까지 세 카드와 제목이 겹치거나 사라지지 않고 같은 길로 복귀함`,async ({page})=>{
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.goto("/inside/#expertise");
    const area=page.locator(".skill-show");
    await area.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const result=await area.evaluate(async (node,picked)=>{
      const cards=Array.from(node.querySelectorAll<HTMLElement>(".skill-stage"),stage=>({
        frame:stage.querySelector<HTMLElement>(".skill-frame")!, title:stage.querySelector("h3")!
      }));
      const {frame}=cards[picked];
      const button=frame.querySelector("button")!, video=frame.querySelector("video")!;
      function sample() {
        const motions=cards.flatMap(({frame,title})=>[frame,title]).map(element=>
          element.getAnimations().find(animation=>animation.id==="film-layout")!);
        const duration=Number(motions[0].effect!.getTiming().duration);
        // 함께 움직이는 3개 제목과 3개 영상을 같은 진행률에서 읽음
        const steps=Array.from({length:41},(_,step)=>{
          for (const motion of motions) motion.currentTime=duration*step/40;
          const origin=node.getBoundingClientRect().top;
          const rects=cards.map(({frame,title})=>{
            const f=frame.getBoundingClientRect(),h=title.getBoundingClientRect();
            if ([frame,title,frame.parentElement!].some(el=>getComputedStyle(el).opacity!=="1")) {
              throw Error("이동 중 카드 또는 제목이 사라짐");
            }
            return {x:f.left,y:h.top-origin,top:f.top-origin,right:f.right,bottom:f.bottom-origin,w:f.width};
          });
          for (const [i,a] of rects.entries()) for(const b of rects.slice(i+1)) {
            if (Math.min(a.right,b.right)-Math.max(a.x,b.x)>1 &&
                Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1) throw Error(`진행률 ${step/40}에서 카드 겹침`);
          }
          return rects;
        });
        for (const motion of motions) motion.currentTime=0;
        return steps;
      }
      // 화면에 영상 전체가 들어오게 하는 페이지 이동과 카드끼리의 이동을 구분함
      const origin=node.getBoundingClientRect().top;
      const before=cards.map(({frame})=>{
        const rect=frame.getBoundingClientRect();
        return {left:rect.left,top:rect.top-origin,width:rect.width};
      });
      button.click();
      const opening=sample();
      await Promise.all(frame.getAnimations().map(a=>a.finished));
      if (video.readyState<2) await new Promise(resolve=>video.addEventListener("loadeddata",resolve,{once:true}));
      const large=frame.getBoundingClientRect().width;
      video.currentTime=video.duration-.18;
      await new Promise(resolve=>video.addEventListener("ended",resolve,{once:true}));
      return {before,opening,large,closing:sample(),still:!!frame.querySelector(".skill-still canvas")};
    },index);
    expect(result.still).toBe(true);
    expect(result.large).toBeGreaterThan(result.before[index].width*2);
    const errors:number[]=[], jumps:number[]=[];
    for (const [step,rects] of result.opening.entries()) {
      for (const [i,rect] of rects.entries()) {
        const reverse=result.closing[40-step][i];
        errors.push(Math.abs(rect.x-reverse.x),Math.abs(rect.top-reverse.top),Math.abs(rect.w-reverse.w));
        if (!step) {
          const from=result.before[i];
          errors.push(Math.abs(rect.x-from.left),Math.abs(rect.top-from.top),Math.abs(rect.w-from.width));
        } else {
          const from=result.opening[step-1][i];
          jumps.push(Math.hypot(rect.x-from.x,rect.top-from.top),Math.abs(rect.w-from.w));
        }
      }
    }
    expect(Math.max(...errors)).toBeLessThan(1);
    expect(Math.max(...jumps)).toBeLessThan(result.large*.1);
    for(const path of [result.opening,result.closing]) {
      const widths=path.map(step=>step[index].w);
      const progress=widths.map(w=>(w-widths[0])/(widths[40]-widths[0]));
      expect(progress[4]).toBeLessThan(.15);
      expect(progress.filter(p=>p>.3 && p<.9).length).toBeGreaterThan(6);
      expect(progress[38]).toBeGreaterThan(.95);
    }
    await expect(page.locator(".skill-still,.skill-control-still,.skill-show audio")).toHaveCount(0);
    await expect(page.locator(".skill-caption:visible")).toHaveCount(3);
  });
}

test("로딩 중에는 표지를 유지하고 연속으로 편을 바꿔도 마지막 한 편만 재생함",async ({page})=>{
  let release!:()=>void;
  const wait=new Promise<void>(resolve=>{release=resolve;});
  await page.route("**/media/design.webm",async route=>{
    await wait;
    await route.abort();
  });
  await page.goto("/inside/#expertise");
  const buttons=page.locator(".skill-play");
  const selected=page.locator(".skill-stage.is-current");
  try {
    await buttons.first().click();
    await expect.poll(()=>selected.locator(".skill-frame").evaluate(el=>el.getAnimations().length)).toBe(0);
    await expect(selected.locator(".skill-still img")).toHaveAttribute("src",/design.webp$/);
    await buttons.evaluateAll(nodes=>{
      (nodes[1] as HTMLButtonElement).click();
      (nodes[2] as HTMLButtonElement).click();
    });
  } finally {
    release();
  }
  await expect(selected.locator("audio")).toHaveAttribute("src","/media/technology-ko.mp3");
  await expect(page.locator(".skill-show audio")).toHaveCount(1);
  await expect(page.locator(".skill-play source")).toHaveCount(2);
  await expect.poll(()=>selected.locator("video").evaluate((video:HTMLVideoElement)=>video.currentTime)).toBeGreaterThan(.2);
  await expect(page.locator(".skill-still,.skill-departing")).toHaveCount(0);
  await expect(selected.locator("[role=status]")).toBeEmpty();
});

test("휴대폰에서 세 번째 영상과 다음 섹션의 화면상 좌표가 전환 첫 프레임에 유지됨",async ({page})=>{
  await page.setViewportSize({width:390,height:850});
  await page.goto("/inside/#expertise");
  const chosen=page.locator(".skill-play").last();
  await chosen.evaluate(node=>node.scrollIntoView({block:"center",behavior:"instant"}));
  for (const open of [true,false]) {
    const drift=await chosen.evaluate((node,opening)=>{
      const area=node.closest(".skill-show")!;
      const position=()=>[node.getBoundingClientRect().top,area.getBoundingClientRect().bottom];
      const before=position();
      const target=opening ? node : area.querySelector(".skill-close")!;
      (target as HTMLButtonElement).click();
      return position().map((v,i)=>Math.abs(v-before[i]));
    },open);
    expect(Math.max(...drift)).toBeLessThan(2);
    await expect(page.locator(".skill-still")).toHaveCount(0);
    await expect.poll(()=>chosen.evaluate(el=>el.parentElement!.getAnimations().length)).toBe(0);
  }
});

test("여섯 언어로 재생 중 제목과 음성이 바뀌고 탐색한 지점에서 음성을 이어감",async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/inside/#expertise");
  const buttons=page.locator(".skill-play");
  const audio=page.locator(".skill-stage audio");
  const checkSync=async()=> {
    await expect.poll(()=>audio.evaluate((el:HTMLAudioElement)=>{
      const video=el.closest("article")!.querySelector("video")!;
      if(el.paused || video.paused || el.readyState<2 || video.seeking || el.seeking) return 30;
      return Math.abs(video.currentTime-el.currentTime);
    })).toBeLessThan(.18);
  };
  for (const [i,key] of ["design","strategy","technology"].entries()) {
    await buttons.nth(i).click();
    const video=buttons.nth(i).locator("video");
    await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
    await video.evaluate((v:HTMLVideoElement)=>{v.currentTime=7;});
    for (const [lang,...headings] of [
      ["en","Who I Am","How I Think","What I Value"],["ja","私について","どう考えるか","大切にすること"],
      ["zh-CN","关于我","我的思考方式","我看重什么"],["de","Wer ich bin","Wie ich denke","Was mir wichtig ist"],
      ["es","Quién soy","Cómo pienso","Qué valoro"],["ko","나를 소개합니다","생각하는 방식","내가 믿는 가치"]
    ]) {
      await page.locator(".language select").selectOption(lang);
      await expect(page.locator(".skill-stage h3")).toHaveText(headings);
      await expect(audio).toHaveCount(1);
      await expect(audio).toHaveAttribute("src",`/media/${key}-${lang}.mp3`);
      await checkSync();
      expect(await audio.evaluate((el:HTMLAudioElement)=>el.currentTime)).toBeGreaterThanOrEqual(6.8);
      const printed=await page.locator(".is-current .film-name").textContent();
      expect(printed?.replace(/\s/g,"")).toBe(headings[i].replace(/\s/g,"")+".");
    }
  }
  await page.locator(".skill-volume").focus();
  await page.keyboard.press("Escape");
  await expect(buttons.last()).toBeFocused();
  await expect(audio).toHaveCount(0);
});

test("음성 요청이 실패해도 자막을 유지하고 다른 편을 고르면 다시 소리가 남",async ({page})=>{
  await page.route("**/media/design-ko.mp3",route=>route.abort());
  await page.goto("/inside/#expertise");
  const first=page.locator(".skill-play").first();
  await first.click();
  await expect(page.locator(".skill-notice")).toContainText("자막으로 재생");
  await expect(page.locator(".skill-volume")).toBeDisabled();
  await expect(page.locator(".is-current .skill-subtitle")).toContainText("민시우");
  await expect.poll(()=>first.locator("video").evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.2);
  await page.locator(".skill-play").nth(1).click();
  await expect(page.locator(".skill-notice")).toBeEmpty();
  await expect(page.locator(".skill-volume")).toBeEnabled();
  await expect.poll(()=>page.locator(".skill-show audio").evaluate((el:HTMLAudioElement)=>el.currentTime)).toBeGreaterThan(.1);
});

test("선택한 영상 안에서 언어와 자막이 바뀌며 휴대폰의 나머지 두 편은 아래에 나란히 놓임", async ({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto("/inside/#expertise");
  const buttons = page.locator(".skill-play");
  const book = buttons.last();
  const video = book.locator("video");
  const subtitle = page.locator(".skill-frame .skill-subtitle").last();
  await book.click();
  await expect(book).toHaveAccessibleName(/일시정지/);
  await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
  await book.click();
  await video.evaluate((v:HTMLVideoElement)=>{v.currentTime=14.6;});
  await expect(subtitle).toHaveText("안내 문구는 이해하기 쉬운지,");
  const [a,b,main] = await buttons.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
  expect(main.top).toBeGreaterThanOrEqual(68);
  expect(main.width).toBeGreaterThan(a.width*2);
  expect(a.top).toBeGreaterThan(main.bottom);
  expect(b.top).toBeCloseTo(a.top,0);
  expect(b.left).toBeGreaterThan(a.right);
  for (const [lang, phrase] of [["en","Can they follow"],["ja","案内は"],["zh-CN","说明"],
    ["de","Anleitung"],["es","Compruebo"],["ko","안내 문구"]]) {
    await page.locator(".language select").selectOption(lang);
    await expect(subtitle).toContainText(phrase);
    await expect(video).toHaveJSProperty("currentTime",14.6);
    expect(await subtitle.evaluate(el=>{
      const box=el.getBoundingClientRect();
      const frame=el.parentElement!.getBoundingClientRect();
      return box.x>=frame.x && box.right<=frame.right && box.bottom<frame.bottom &&
        box.top>=frame.top + .75*frame.height && el.scrollWidth<=el.clientWidth;
    })).toBe(true);
  }
  // 한국어 녹음의 쉼은 세 번째 자막 구간의 중간 시각보다 앞에 있음
  await video.evaluate((v:HTMLVideoElement)=>{v.currentTime=15.9;});
  await expect(subtitle).toHaveText("실수해도 스스로 바로잡을 수 있는지 확인합니다.");
  await buttons.first().click();
  await expect(video.locator("source")).toHaveCount(0);
  await expect(buttons.first()).toHaveAccessibleName(/일시정지/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".skill-caption:visible")).toHaveCount(3);
  await expect(page.locator(".skill-play source")).toHaveCount(0);
  await buttons.nth(1).click();
  await page.getByRole("button",{name:"세 편 나란히 보기"}).click();
  await expect(buttons.nth(1)).toBeFocused();
  await expect(page.locator(".skill-stage.is-current")).toHaveCount(0);
});

test("휴대폰에서 영상을 지나 기록으로 내리면 재생을 멈추고 읽던 위치를 유지함", async ({page})=>{
  await page.setViewportSize({width:390,height:850});
  await page.goto("/inside/#expertise");
  const play = page.locator(".skill-play").last();
  await play.click();
  await expect(play).toHaveAttribute("data-playing","");
  const show = page.locator(".skill-show");
  const scroll = (bottom: number) => show.evaluate((el,y)=>{
    window.scrollBy({ top: el.getBoundingClientRect().bottom - y, behavior:"instant" });
  },bottom);
  await scroll(90);
  await expect(play).not.toHaveAttribute("data-playing","");
  await expect(play).toHaveAttribute("aria-expanded","true");
  await scroll(-10);
  await expect(show.locator("source")).toHaveCount(0);
  expect(Math.abs(await show.evaluate(el=>el.getBoundingClientRect().bottom)+10)).toBeLessThan(2);
});

test("전문 분야 영상 요청 실패 후 재시도하고 휴대폰에서 여섯 언어의 설명을 읽음", async ({page})=>{
  await page.setViewportSize({width:320,height:780});
  const files = /\/media\/.*\.(webm|mp4)$/;
  await page.route(files,route=>route.abort());
  await page.goto("/inside/#expertise");
  const design=page.locator(".skill-stage").first();
  const button=design.locator(".skill-play");
  const status=design.getByRole("status");
  await button.click();
  await expect(status).toContainText("다시 시도");
  for (const [lang, title] of [["en","Learning through practice"],["ja","実践から学ぶ"],["zh-CN","在实践中学习"],
    ["de","Lernen durch Ausprobieren"],["es","Aprender con la práctica"],["ko","배움과 기술적 탐구"]]) {
    await page.locator(".language select").selectOption(lang);
    await expect(design.locator("h4")).toHaveText(title);
    await expect(button).toHaveAccessibleName(new RegExp(title));
    expect(await page.locator(".skill-show").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  }
  await page.unroute(files);
  await button.click();
  await expect.poll(()=>button.locator("video").evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
  await expect(status).toBeEmpty();
});

test("전문 분야는 WebM을 못 받으면 같은 영상의 MP4로 이어짐", async ({page})=>{
  await page.route("**/media/*.webm",route=>route.abort());
  await page.goto("/inside/#expertise");
  const button=page.locator(".skill-play").nth(1);
  const video=button.locator("video");
  test.skip(!await video.evaluate((v:HTMLVideoElement)=>v.canPlayType('video/mp4; codecs="avc1.64001F"')), "H.264 미지원 환경");
  await button.click();
  await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
  await expect(video).toHaveJSProperty("currentSrc",new URL("/media/strategy.mp4", page.url()).href);
  await expect(page.locator(".skill-stage [role=status]").nth(1)).toBeEmpty();
});

for (const mode of ["reduce", "no-preference"] as const) {
  test(`Inside 소개글과 태그, 링크가 차례로 강조되고 키보드 탐색 시 즉시 읽힘 · ${mode}`, async ({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.emulateMedia({reducedMotion:mode});
    await page.goto("/inside/#top");
    await page.evaluate(() => document.fonts.ready);
    const profile = page.locator(".profile-layout");
    const effects = () => profile.evaluate(el => el.getAnimations({subtree:true})
      .filter(a=>a.id.startsWith("profile-"))
      .map(a=>({id:a.id,delay:a.effect!.getTiming().delay ?? 0})));
    const show = () => profile.evaluate(el=>el.scrollIntoView({behavior:"instant",block:"center"}));
    const text = await profile.textContent();
    await show();
    await expect.poll(async ()=>(await effects()).length).toBe(12);
    const active = (await effects()).sort((a,b)=>a.delay-b.delay);
    expect(active.map(a=>a.id)).toEqual([
      ...Array(5).fill(mode==="reduce"?"profile-ink":"profile-type"),
      ...Array(5).fill("profile-tag"),"profile-link","profile-link",
    ]);
    await profile.locator(".journal-ref").focus();
    expect(await effects()).toHaveLength(0);
    await expect(profile.locator(".bio p").last()).toHaveCSS("clip-path","none");
    expect(await profile.textContent()).toBe(text);
  });
}
