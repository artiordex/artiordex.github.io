/*
파일명: lettering.ts
경로: src/scripts/animations/hero/lettering.ts
목적: 이름의 낙하와 재조합, 책에서 작업 화면으로 들어가는 동작을 연결함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
import { createDesk } from "./desk";
import {
  arc,
  deskStart,
  diveStart,
  ballRest,
  signatureDelay,
  signatureLayout,
  at,
  glide,
  mix,
  query,
  settle,
  show,
  span,
  transform,
  type Frame,
  type Pointer,
} from "./motion";

// 주석의 중심과 안내선이 닿는 지점이며 단위는 SVG 좌표임
type Pin = [number, number, number, number];
const poster: Pin[] = [
  [145, 35, 145, 95], [812, 35, 812, 96],
  [321, 754, 321, 685], [723, 754, 723, 685],
];
const collage: Pin[] = [
  [773, 142, 215, 283], [1051, 78, 675, 201],
  [1034, 761, 646, 1038], [1362, 39, 1191, 87],
];
const mobilePoster: Pin[] = [
  [162, 243, 162, 344], [720, 243, 720, 344],
  [230, 859, 230, 743], [737, 859, 737, 743],
];
const mobileCollage: Pin[] = [
  [155, 708, 205, 283], [480, 612, 672, 201],
  [470, 1444, 658, 1038], [810, 566, 1146, 93],
];
// 첫 S는 바닥을 기준으로 눌렸다가 튀고, 나머지 활자는 그 충격을 순서대로 받음
function createOverture(hero: HTMLElement) {
  const get = query(hero);
  const word = get("#overture");
  const impact = get("#landing");
  const letters = Array.from(word.querySelectorAll("text"));
  const origin = [139, 374, 537, 754, 1039, 1244];
  const question = [95, 750, 1080, 427, 983, 1205];
  const destination = [131, 386, 574, 800, 1102, 1344];
  return (t: number, mobile: boolean) => {
    const answer = glide(t, 2800, 3410);
    show(word, 1 - glide(t, 3440, 3500));
    if (t > 3650) return;
    const scale = mobile ? 0.71 : 1.035;
    const baseline = mobile ? 105 : 383;
    const axis = baseline - 140;
    const squeeze = 1 - span(t, 3310, 3500) ** 2;
    transform(
      word,
      `translate(${mobile ? 500 : 750} ${mobile ? 740 : 395}) scale(${scale}) translate(-750 ${axis - 395}) scale(1 ${squeeze}) translate(0 ${-axis})`,
    );
    const drop = span(t, 0, 500);
    const bounce = arc(span(t, 550, 900)) * 55 + arc(span(t, 910, 1050)) * 9;
    const squash = arc(span(t, 485, 605)) * 0.17 + arc(span(t, 870, 970)) * 0.04;
    const scatter = glide(t, 520, 1160);
    const ripple = settle(t, 490, 950);
    transform(impact, at(750, 531, 0.55 + ripple * 1.1));
    show(impact, span(t, 490, 530) * (1 - glide(t, 535, 920)));
    letters.forEach((glyph, i) => {
      const reverse = span(t, 1660 + i * 16, 2390 + i * 16);
      const turn = glide(reverse, 0, 1);
      const flip = i === 1 || i === 5;
      const solo = i === 0 || i === 2;
      const x0 = mix(750, origin[0] + 54, scatter) + origin[i] - origin[0];
      const grow = i === 0 ? 1 : settle(t, 615 + i * 68, 1030 + i * 68, 1.05);
      const x = mix(mix(x0, question[i], turn), 750 + (destination[i] - 750) * 0.95, answer);
      const base = i === 0 ? (mobile ? 455 : 165) * (drop * drop - 1) - bounce : 60 * (1 - grow);
      const y =
        mix(525, baseline, answer) +
        base +
        (i === 3 ? -173 : i === 1 ? 114 : -58) * (arc(turn) + arc(answer)) +
        (i === 3 ? 52 * arc(answer) : 0);
      const face = reverse >= 0.5 && answer < 0.5;
      if (flip) {
        const next = face ? (i === 5 ? "?" : "h") : i === 5 ? "o" : "H";
        if (glyph.textContent !== next) glyph.textContent = next;
        glyph.setAttribute("textLength", i === 1 ? (face ? "237" : "262") : "218");
      }
      glyph.style.fill = i === 5 && face ? "var(--gold)" : "currentColor";
      const fold = flip ? Math.abs(Math.cos(Math.PI * (turn + answer))) : 1;
      const angle = i === 0 ? -24 * (1 - drop) + 7 * arc(scatter) : (i === 3 ? -15 : 9) * arc(turn);
      const deform = i === 0 ? squash : 0;
      const size =
        grow *
        (1 + 0.12 * turn * (1 - answer)) *
        (solo ? 1 - glide(turn, 0, 0.58) * (1 - glide(answer, 0.35, 1)) : 1);
      transform(glyph, at(x, y, size, angle) + ` scale(${fold * (1 + deform)} ${1 - deform})`);
    });
  };
}

export function createLettering(hero: HTMLElement) {
  const get = query(hero);
  const overture = createOverture(hero);
  const desk = createDesk(hero);
  const bookTitle = get("#question-title"), sheet = get("#left-note");
  const lens = get("#desk-camera"),
    art = get("#pages");
  const letters = get("#letters"),
    signature = get("#signature"),
    cut = get("#opening");
  const glyphs = [...letters.querySelectorAll<SVGElement>("[data-glyph]")];
  const circle = get("#second-o"),
    overlap = get("#overlap"),
    snippet = get("#snippet");
  const mask = get("#m-mask"),
    bezier = get("#bezier"),
    anchor = get("#anchor");
  const draft = get("#draft"),
    handles = get("#handles"),
    period = get("#period");
  const crossing = get("#crossing");
  const kicker = get<HTMLElement>(".mind-kicker"),
    text = get<HTMLElement>(".statement");
  const panel = get<HTMLElement>(".identities"),
    leaders = get("#leaders");
  const roles = [...panel.querySelectorAll("button")];
  const pins = [...leaders.querySelectorAll("g")].map((group) => ({
    group,
    path: group.querySelector("path")!,
    dot: group.querySelector("circle")!,
  }));
  const signoff = get<HTMLElement>(".signoff");
  const position = (element: HTMLElement, x: number, y: number, mobile: boolean) => {
    element.style.left = x / (mobile ? 10 : 15) + "%";
    element.style.top = y / (mobile ? 14.9 : 7.9) + "%";
  };

  return ({ t: time, mobile, dx, dy, role }: Frame): Pointer | undefined => {
    const finale = time >= 27700 + signatureDelay;
    const t = finale ? time - signatureDelay : time;
    overture(t, mobile);
    const answer = glide(t, 3270, 4080);
    const arrival = finale ? glide(t, 28000, 29200) : answer;
    // 노트북에 앞서 활자를 왼쪽에 안착시키고 책을 확대하기 전에 안내선을 접음
    const p = finale ? 0 : glide(t, 7940, 9540);
    const dive = glide(t, diveStart, 19000);
    const cover = finale ? glide(t, 28300, 28600) : glide(t, 3460, 3610) * (1 - glide(t, diveStart-150, diveStart+285));
    const reveal = glide(t, 3780, 4380) * (1 - glide(t, diveStart-250, diveStart+115));
    const labels = (1 - glide(p, 0, 0.2) + glide(p, 0.78, 1)) * reveal;
    show(letters, cover);
    show(leaders, labels);
    show(panel, labels);
    panel.inert = labels < 0.72;
    show(kicker, p * labels);
    show(text, labels);
    show(lens, glide(p, 0.02, 0.33) * (1 - glide(t, 19400, 19800)));
    show(crossing, glide(p, 0.06, 0.25) * (1 - glide(p, 0.62, 0.94)));
    const signAt = mobile ? 29100 : 29960;
    signoff.hidden = !finale || t < signAt;
    if (!signoff.hidden) {
      const signed = settle(t, signAt, signAt + 680);
      show(signoff, signed);
      signoff.style.transform = `translateY(${(1 - signed) * 28}px)`;
      signoff.inert = signed < 0.75;
    }
    if (t < 3270 || (t > 19800 && !finale)) return;

    const layout = signatureLayout(mobile);
    const size = mix(layout.size, mobile ? .46 : .397, p);
    const x = mix(layout.x, mobile ? 6 : 4, p);
    const y = mix(layout.y, mobile ? 95 : 245, p);
    const wave = finale ? 0 : Math.sin(t * 0.002);
    const scale = finale ? mix(0.52, 1, settle(t, 28000, 29300, 0.43)) : 1;
    const pivot = finale ? 304 : 145;
    const unfold = finale ? mix(.2, 1, settle(t, 28300, 29160, .62)) : settle(t, 3460, 4040, .77);
    transform(
      letters,
      at(x + 750 * size, y + pivot * size, size * scale) + ` scale(1 ${unfold}) translate(-750 ${-pivot})`,
    );
    glyphs.forEach((glyph, i) => {
      const u = finale ? 1 : settle(t, 3310 + i * 32, 3860 + i * 44, 0.7);
      const lift =
        (1 - u) * 64 +
        arc(p) * (i % 2 ? 22 : -22) +
        (finale ? 0 : (1 - p) * (5 * Math.sin(t * 0.002 - i * 0.72) + dy * (i - 3) * 3));
      transform(glyph, `translate(0 ${lift})`);
    });
    const center = finale ? 1344 : mix(1344 + wave * 14 + dx * 12, 1410, p);
    transform(circle, at(center, 145));
    overlap.setAttribute("cx", String(center));
    show(snippet, finale ? 0 : 1 - glide(p, 0, 0.27));
    show(signature, finale ? glide(t, 28800, 29350) : 0);
    if (finale)
      transform(signature, at(center, 145, settle(t, 28800, 29550, 1.4), -90 * (1 - glide(t, 28800, 29600))));
    const edit = glide(p, 0, 0.55);
    const control = mix(345 + wave * 16 + (finale ? 0 : dx * 18), -60, edit);
    const curve = `M${mix(90, -12, edit)} 290C${mix(210 + wave * 65, -50, edit)} 290 ${control - 177} 0 ${control} 0`;
    mask.setAttribute("d", p > 0.5 ? "M-1 -1H362V292H-1Z" : curve + "H370V310H-1V290Z");
    bezier.setAttribute("d", curve);
    anchor.setAttribute("cx", String(control));
    show(handles, (1 - edit) * arrival);
    show(draft, (1 - edit) * arrival);
    period.setAttribute("r", String(finale ? (t < 27700 + ballRest ? 0 : 49) : 49 + 9 * arc(p) + 4 * wave));
    if (finale) return;

    // 원화와 커서, 네 안내선이 같은 초점으로 수렴하도록 화면 좌표를 공유함
    const elapsed = Math.max(0, t - deskStart);
    const rendered = p > 0 ? desk(elapsed, role) : undefined;
    const fit = mobile ? 0.696 : 0.602;
    const ax = (mobile ? 500 : 1067) - 701 * fit + dx * 5 * (1 - dive);
    const ay = (mobile ? 994 : 402) - 561 * fit + dy * 4 * (1 - dive);
    const project = (x: number, y: number): [number, number] => [ax + fit * x, ay + fit * y];
    const path = glide(t, 8160, 9650);
    const [px, py] = project(216, 395);
    transform(
      crossing,
      at(
        mix(mobile ? 894 : 1348, px, path) + arc(path) * 82,
        mix(mobile ? 435 : 238, py, path) + arc(path) * 135,
        mix(mobile ? 0.68 : 1, 0.51, path),
        11 * path + 17 * arc(path),
      ),
    );
    transform(art, at(ax, ay, fit));
    const edge = 1260 - 1470 * glide(t, 8520, 9800);
    cut.setAttribute("d", `M-5 ${edge} Q300 ${edge - 160} 730 ${edge - 71} T1409 ${edge - 78} V1130H-5Z`);

    // 책과 질문에 같은 카메라를 적용해 확대 전후에 획의 위치를 유지함
    const [sx, sy] = project(534, 915);
    const cx = mobile ? 500 : 750,
      cy = mobile ? 745 : 395;
    const zoom = Math.pow((mobile ? 1.23 : 1.49) * 3.84 / fit, dive);
    const fx = mix(sx, cx, dive),
      fy = mix(sy, cy, dive);
    const camera = at(fx, fy, zoom) + ` translate(${-sx} ${-sy})`;
    transform(lens, camera);
    // 세로 화면에서도 종이가 여백까지 펼쳐지고 글씨는 원래 비율을 유지함
    const spread = glide(t, 18100, 19000);
    transform(sheet, `translate(534 915) scale(${1 + .24 * spread} ${1 + (mobile ? 1.65 : .28) * spread}) translate(-534 -915)`);
    if (t >= 17300 && t < 19400) transform(bookTitle, at(fx, fy, zoom * fit / 3.84));
    position(kicker, mobile ? 9 : 5, mobile ? 8 : 166, mobile);
    position(
      text,
      mobile ? mix(15, 10, p) : mix(954, 5, p),
      mobile ? mix(1090, 467, p) : mix(558, 574, p),
      mobile,
    );
    text.style.fontSize = (mobile ? mix(6.15, 4.85, p) : mix(2.46, 2.05, p)) + "cqw";
    const source = mobile ? mobilePoster : poster;
    const destination = mobile ? mobileCollage : collage;
    const highlight = rendered?.role ?? role;
    pins.forEach(({ group, path, dot }, i) => {
      const [tx, ty, localX, localY] = destination[i];
      const [endX, endY] = project(localX, localY);
      const [cx, cy, px, py] = source[i].map((v, j) => mix(v, [tx, ty, endX, endY][j], p));
      position(roles[i], cx, cy, mobile);
      // 각 역할은 대상의 외곽에서 멈추고 이동 중에는 선을 접어 다른 글씨를 가리지 않음
      const stem = cy + Math.sign(py - cy) * (mobile ? 36 : 22);
      const lit = i === highlight;
      show(group, (1 - glide(p, 0, .12) + glide(p, .91, 1)) * (lit ? 1 : .68));
      path.setAttribute("d", `M${cx} ${stem}L${px} ${py}`);
      path.style.strokeDashoffset = String(1 - glide(t, 3770 + i * 85, 4200 + i * 85));
      group.classList.toggle("hot", lit);
      roles[i].classList.toggle("lit", lit);
      dot.setAttribute("r", String((mobile ? 7 : 5.5) + (lit ? 4 : 0)));
      dot.setAttribute("cx", String(px));
      dot.setAttribute("cy", String(py));
    });
    if (!rendered || t < deskStart) return;
    const hand = rendered.point;
    const [mx, my] = project(hand.x, hand.y);
    return {
      ...hand,
      opacity: (hand.opacity ?? 1) * (1 - glide(t, 18060, 18520)),
      x: fx + (mx - sx) * zoom,
      y: fy + (my - sy) * zoom,
      size: mix(mobile ? 1.06 : 0.7, mobile ? 1.38 : 1, dive),
    };
  };
}
