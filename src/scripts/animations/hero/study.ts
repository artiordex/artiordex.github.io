/*
파일명: study.ts
경로: src/scripts/animations/hero/study.ts
목적: 고객 질문에서 수집·정리·보고를 시연하고 두 번째 완료 표시를 이름의 마침표로 연결함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
import { translate } from "../../language";
import {
  arc, at, floorHits, glide, mix, query, settle, show, signatureAt, signatureLayout, span, studyIndex,
  studyMarks, transform, type Pointer,
} from "./motion";

const steps = ["question", "flow", "rules", "run", "repeat"];
const captions = ["과정 보기", "조건 설정", "자동화 시작", "다음 월요일", "다시 보기"];
export const announcements = [
  "혹시 이런 것도 자동으로 되나요? 된다면, 어디까지 가능할까요?",
  "복잡함을 단순하게. 수집, 정리, 보고로 나눕니다.",
  "모호함을 명확하게. 5개 기관에서 신규 자료만 매주 월요일 오전 9시에 수집합니다.",
  "생각을 실행으로. 이번 월요일 주간 보고서가 완성됐습니다.",
  "다음 월요일 오전 9시, 클릭 없이 주간 보고서가 완성됐습니다.",
];

function words(target: Element, value: string) {
  if (target.textContent !== value) target.textContent = value;
}

// 종이의 시작점은 질문 장면의 마지막 스케치이며 가운데 도표로 다시 모임
function collectFiles(hero: HTMLElement) {
  const pages = [...hero.querySelectorAll<SVGUseElement>("#study-files use")];
  const desktop = [
    [-604,-216,-14], [598,188,18], [-529,57,13], [531,-126,-8],
    [-592,208,-10], [620,-190,13], [495,97,-7], [-458,-173,9],
  ];
  const portrait = [
    [-300,-488,-13], [310,472,15], [-68,476,8], [289,-462,12],
    [-302,463,-15], [24,-492,-4], [113,476,-9], [-125,-396,11],
  ];
  return (t: number, mobile: boolean, cx: number, cy: number, x: number, y: number, fx: number, fy: number) => {
    const positions = mobile ? portrait : desktop;
    pages.forEach((page, i) => {
      const [ox, oy, tilt] = positions[i];
      const f = settle(t, 24300 + i * 65, 25250 + i * 65, .62);
      // 제목을 가릴 수 있는 쪽의 종이가 먼저 도표 쪽으로 빠져나감
      const nearTitle = mobile ? oy < 0 : ox < 0;
      const begin = nearTitle ? 28570 + i * 25 : 28840 + i * 61;
      const gather = glide(t, begin, begin + (nearTitle ? 830 : 960));
      const drift = Math.sin(t / 440 + i * 1.7);
      const tx = mix(x, cx + ox + drift * 6, f);
      const ty = mix(y, cy + oy + drift * 10, f);
      transform(page, at(
        mix(tx, fx, gather) + arc(gather) * 90 * (i % 2 ? -1 : 1),
        mix(ty, fy, gather) - arc(gather) * (oy < 0 ? 58 : 105 + 11 * i),
        mix(mobile ? 1.1 : .96, .33, glide(gather, 0, .79)) * f,
        (tilt + drift * 2 + (1 - f) * 45) * (1 - gather),
      ));
      show(page, 1 - glide(gather, .84, 1));
    });
  };
}

export function createStudy(hero: HTMLElement) {
  const get = query(hero);
  const layer = get("#study"), brief = get("#brief");
  const question = get("#client-question"), followup = get("#client-followup"), mark = get<SVGPathElement>("#how-far");
  const tip = mark.getPointAtLength(mark.getTotalLength());
  const papers = collectFiles(hero);
  const principles = get("#principles"), no = get("#phase-no");
  const titles = [...hero.querySelectorAll<SVGGElement>("#principle-titles > g")];
  const flow = get("#flow"), rail = get("#flow-rail"), bead = get("#flow-bead");
  const disks = [...hero.querySelectorAll<SVGGElement>("#flow-steps > g")];
  const card = get("#automation-card"), rules = get("#rules-panel"), run = get("#run-panel");
  const rows = [...hero.querySelectorAll<SVGGElement>("#rules-panel > g")];
  const week = get("#week-label"), date = get("#report-date"), flip = get("#date-flip");
  const print = get("#report-print"), clock = get("#report-clock"), result = get("#report-status");
  const track = get("#progress-base"), progress = get("#progress-value");
  const wallMark = get("#wall-contact"), floorMark = get("#floor-contact");
  const done = get("#completion-dot"), check = get("#report-check");
  const buttonContact = get("#study-contact"), confirm = get("#study-confirm"), arrow = get("#study-arrow");
  const control = get("#study-button"), cta = get("#study-cta");
  const action = get<HTMLButtonElement>(".study-switch");
  let previous = -1;

  return (t: number, mobile: boolean, cx: number, cy: number, x: number, y: number): Pointer => {
    const step = studyIndex(t);
    if (step !== previous || cta.textContent !== translate(captions[step])) {
      layer.dataset.step = steps[step];
      words(cta, translate(captions[step]));
      action.setAttribute("aria-label", translate("보고서 자동화 예시") + " · " + translate(captions[step]));
      previous = step;
    }
    const [start, simplify, clarify, automate, monday] = studyMarks;
    const intro = settle(t, start + 275, start + 1140, .45);
    const clear = glide(t, simplify - 390, simplify + 490);
    const leave = glide(t, signatureAt, signatureAt + 845);
    const turn = glide(t, start + 50, start + 1000);
    const bx = mix(x, cx, turn);
    const by = mix(y, cy, turn) - 52 * arc(turn);
    const cardX = mobile ? cx : 1113, cardY = mobile ? 881 : cy;
    const k = mobile ? 1.21 : .99;
    const flowX = mobile ? 500 : 1108, flowY = mobile ? 830 : 365;
    const flowSize = mobile ? 1.16 : .955;
    if (t < simplify + 1460) papers(t, mobile, cx, cy, x, y, flowX - 257 * flowSize, flowY);
    show(get("#study-files"), t < simplify + 1460 ? 1 : 0);
    show(brief, glide(t, start+390, start+840) * (1 - clear));
    transform(brief, at(bx, by, (.49 + .51 * intro) * (1 + .55 * clear), (1-turn)*12 - 7*arc(clear)));
    const ask = glide(t, 24780, 25380), more = glide(t, 25900, 26700);
    show(question, ask);
    transform(question, at(0, (1-ask)*31));
    show(followup, more);
    transform(followup, at(0, (1-more)*55));
    const underline = glide(t, 26700, 27600);
    mark.style.strokeDashoffset = String(1 - underline);

    const showTitle = glide(t, simplify + 170, simplify + 775);
    const px = mobile ? 98 : 58, py = mobile ? 126 : 170;
    show(principles, showTitle * (1-leave));
    transform(principles, at(px - 56 * (1-showTitle), py - 68*leave, mobile ? 1.45 : 1.08));
    words(no, ("0" + Math.min(3, Math.max(1,step))) + " / 03");
    titles.forEach((title, i) => {
      const arrived = glide(t, studyMarks[i+1], studyMarks[i+1]+520);
      const out = i === 2 ? 0 : glide(t, studyMarks[i+2]-320, studyMarks[i+2]);
      show(title, arrived * (1-out));
      transform(title, at(0, 55*(1-arrived) - 60*out));
      title.querySelector("path")!.style.strokeDashoffset =
        String(1-glide(t, studyMarks[i+1]+275, studyMarks[i+1]+960));
    });

    const pack = glide(t, clarify-410, clarify+490);
    show(flow, 1-pack);
    transform(flow, at(flowX, flowY, flowSize * (1-.28*pack)));
    disks.forEach((disk, i) => {
      const f = settle(t, 29500 + i*335, 30180+i*335, .82);
      transform(disk, at((i-1)*257*(1-pack), -16 + 48*(1-f), f, (1-f)*13));
      show(disk, f);
    });
    const pass = glide(t, 29720, 30800);
    rail.style.strokeDashoffset = String(1-pass);
    transform(bead, at(mix(-235,235,pass),-16));
    show(bead, arc(pass));

    const open = settle(t, clarify-210, clarify+571,.53);
    show(card, glide(t, clarify-210, clarify+170) * (1-leave));
    transform(card, at(cardX,cardY,k * (.46 + .54*open)*(1-.19*leave), (1-open)*7));
    const startRun = glide(t, automate, automate+540);
    show(rules, 1-startRun);
    transform(rules, at(0, -50 * startRun));
    rows.forEach((row,i) => {
      const f=glide(t, clarify+95+i*188, clarify+620+i*188);
      transform(row,at(34*(1-f),0));
      show(row,f);
    });
    show(run, startRun);
    const change = glide(t,monday,monday+780);
    const next = change > .49;
    words(date, next ? "13" : "06");
    words(week, translate(next ? "다음 월요일" : "이번 월요일"));
    transform(flip, "translate(0 -48) scale(1 " + arc(change) + ") translate(0 48)");
    show(flip, arc(change));
    const printing = next ? glide(t,38750,39550) : glide(t,35700,36550);
    const ready = next ? glide(t,39450,39870) : glide(t,36470,36860) * (1-glide(t,37800,38220));
    const output = next ? settle(t,38800,39600,.73) : settle(t,35740,36590,.7) * (1-glide(t,37800,38220));
    show(print, output);
    transform(print, at(0,(1-output)*96, .92+.08*output, (1-output)*10));
    show(track, (1-ready)*.12);
    show(progress, 1-ready);
    progress.setAttribute("width", String(262*printing));
    words(clock, next && t < 38750 ? "08:59" : "09:00");
    show(clock, startRun);
    show(result,ready);

    // 같은 주황색 인장이 완료 표시에서 실제 이름의 마침표 좌표로 이동함
    const elapsed = t - signatureAt;
    const dest = signatureLayout(mobile);
    const dx = dest.x + 843 * dest.size, dy = dest.y + 560 * dest.size;
    const sx = cardX + 246 * k, sy = cardY + 67 * k;
    const radius = mix(k * ready, dest.size, glide(elapsed, 100, 520));
    const wall = 2 * cx - 49 * dest.size;
    const flight = span(elapsed, 100, floorHits[0]);
    const wallHit = 1 - glide(Math.abs(elapsed - 580), 0, 85);
    const gravity = .00165 * dest.size;
    const firstX = dx + 260 * dest.size;
    let bxBall = elapsed < 580
      ? mix(sx, wall, span(elapsed, 100, 580))
      : mix(wall, firstX, span(elapsed, 580, floorHits[0]));
    let byBall = mix(sy, dy, flight) - gravity * (floorHits[0] - 100) ** 2 * arc(flight) / 8;
    let impact = 0;
    for (const [i, hit] of floorHits.entries()) {
      const strength = .24 * Math.pow(.62, i);
      impact += strength * (1 - glide(Math.abs(elapsed - hit), 0, 65));
      if (elapsed < hit) continue;
      const nextHit = floorHits[i + 1] ?? hit;
      const dt = Math.min(elapsed, nextHit) - hit;
      byBall = dy - gravity * dt * (nextHit - hit - dt) / 2;
    }
    if (elapsed >= floorHits[0]) {
      const roll = span(elapsed, floorHits[0], floorHits[floorHits.length - 1]);
      bxBall = dx + (firstX - dx) * (1 - roll) ** 2;
    }
    // 압축 중에도 공의 바깥쪽이 벽과 바닥의 접점에 붙어 있도록 중심을 보정함
    const windup = arc(span(elapsed, -65, 100));
    bxBall -= 9 * windup * k;
    byBall += 7 * windup * k;
    const squash = 1 + impact - .22 * wallHit + .09 * windup;
    const contact = glide(elapsed, 420, 580) * (1 - glide(elapsed, 580, 850));
    show(wallMark, contact);
    const hitTime = span(580, 100, floorHits[0]);
    const hitY = mix(sy, dy, hitTime) - gravity * (floorHits[0] - 100) ** 2 * arc(hitTime) / 8;
    transform(wallMark, at(2 * cx - 4, hitY, dest.size * contact));
    const nearFloor = 1 - glide(dy - byBall, 0, 140 * dest.size);
    show(floorMark, .2 * nearFloor * glide(elapsed, 1000, 1320) * (1 - glide(elapsed, 2600, 2820)));
    transform(floorMark, at(bxBall, dy + 49 * dest.size, dest.size * (.6 + .4 * nearFloor)));
    show(done, ready);
    transform(done, at(bxBall + 49 * radius * .22 * wallHit,
      byBall + 49 * radius * impact / (1 + impact), radius) + ` scale(${squash} ${1 / squash})`);
    show(check, 1-glide(t,signatureAt,signatureAt+480));
    check.style.strokeDashoffset = String(1-ready);

    const onBrief = step === 0;
    const size = onBrief ? (mobile ? 1.27 : 1.03) : (mobile ? 1.4 : 1.05);
    const ux = onBrief ? cx : mobile ? 500 : 230;
    const uy = onBrief ? cy+(mobile ? 209 : 211) : mobile ? 1343 : 586;
    // 각 버튼과 포인터가 동일한 누름 시간축을 사용한다.
    const click = t < simplify ? span(t, 28200, 28800)
      : t < clarify ? span(t, 31200, 31800)
      : t < automate + 220 ? span(t, automate - 420, automate + 220)
      : t < monday ? span(t, 37100, 37700) : span(t, 40300, 40900);
    const feedback = glide(click, .08, .32) * (1-glide(click, .81, 1));
    show(buttonContact, feedback);
    show(confirm, feedback);
    show(arrow, 1-feedback);
    const press = arc(click);
    const scale = size*(1-.07*press);
    transform(control, at(ux, uy, scale) + " translate(-165 -41)");
    const fadeAt = step === 2 ? automate - 110 : (studyMarks[step+1] ?? signatureAt) - 215;
    const visibility = onBrief ? glide(t,26750,27450)*(1-clear) :
      glide(t, studyMarks[step]+420,studyMarks[step]+855) *
      (1-glide(t, fadeAt, studyMarks[step+1] ?? signatureAt));
    show(control, visibility);
    action.hidden = visibility < .2;
    action.style.left = (ux-165*size)/(cx*2)*100 + "%";
    action.style.top = (uy-41*size)/(cy*2)*100 + "%";
    action.style.width = 330*size/(cx*2)*100 + "%";
    action.style.height = 82*size/(cy*2)*100 + "%";

    // 질문 → 과정 보기 → 흐름도 → 조건 설정 → 규칙 → 자동화 시작 → 보고서
    // 첫 줄을 지나지 않고 질문 오른쪽 여백에서 밑줄과 버튼으로 이어짐
    const arrive = glide(t,24280,25480);
    const trace = glide(t,25520,27560);
    const follow = glide(t,27550,28200);
    const toFlow = glide(t,28800,29700);
    const toRules = glide(t,30500,31200);
    const route = glide(t,31850,33100);
    const toStart = glide(t,33800,34980);
    const returnToButton = glide(t,36320,37100);
    const toResult = glide(t,35620,36320) * (1-returnToButton);
    const margin = mobile ? 371 : 404;
    const promptX = mix(mix(x, cx+mix(margin,tip.x+42,trace),arrive),cx+106*scale,follow) + 38*arc(follow);
    const promptY = mix(mix(y, cy+mix(149,tip.y+25,trace),arrive),cy+(mobile ? 209 : 211),follow) + 40*arc(follow);
    const flowTipX = mix(promptX,flowX+flowSize*mix(-251,251,pass),toFlow);
    const flowTipY = mix(promptY,flowY-110*flowSize,toFlow)-128*arc(toFlow);
    const buttonX = ux+106*scale;
    const pathX = mix(mix(flowTipX,buttonX,toRules),cardX+12*k,route);
    const pathY = mix(mix(flowTipY,uy,toRules)+arc(toRules)*108,cardY+130*k,route);
    if (t >= monday) {
      const replay = glide(t, 40150, 40350);
      return { x: buttonX + (1-replay)*80, y: uy + (1-replay)*48,
        opacity: replay * (1-glide(t,40800,41000)), press: click };
    }
    return {
      x: mix(mix(pathX,buttonX,toStart) + arc(toStart)*71, cardX+102*k, toResult),
      y: mix(mix(pathY,uy,toStart) + arc(route)*151 + arc(toStart)*120,cardY+230*k,toResult) + 78*arc(toResult) - 132*arc(returnToButton),
      angle: -19*arc(toStart) + 13*arc(toFlow) + 16*arc(toRules) - 12*arc(toResult),
      opacity: 1-glide(t,37700,37900),
      press: click,
    };
  };
}
