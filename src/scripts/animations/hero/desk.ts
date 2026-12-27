/*
파일명: desk.ts
경로: src/scripts/animations/hero/desk.ts
목적: 책등에 고정한 종이의 단면을 투영하고 장마다 책과 화면 사이를 커서로 연결함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { createDisplays, deskPhase, deskRoles, deskStill, headingCorner } from "./displays";
import { arc, glide, mix, query, show, span, type Pointer } from "./motion";

type Point = [number, number];
type Surface = (u: number, v: number) => Point;

// 책등에서 자유단까지 호의 길이가 일정한 원통 단면을 적분함
// 수직일 때는 비틀림과 곡률이 함께 0이 되어 양면의 인쇄가 책등 한 선에서 교대함
function projectLeaf(progress: number, shadow = false): Surface {
  const theta = Math.PI * progress;
  const twist = .14 * Math.sin(2 * theta) ** 2;
  return (u, v) => {
    const angle = theta + (v - .5) * twist;
    const bend = .78 * Math.sin(2 * angle);
    const start = angle + bend / 2;
    const end = start - bend * u;
    const width = 234 + 50 * v;
    const x =
      width * (Math.abs(bend) < 0.0001 ? u * Math.cos(angle) : (Math.sin(start) - Math.sin(end)) / bend);
    const z =
      width * (Math.abs(bend) < 0.0001 ? u * Math.sin(angle) : (Math.cos(end) - Math.cos(start)) / bend);
    const near = 1 + z * 0.00038;
    const base = 850 + v * 146 - 10 * Math.sin(u * Math.PI * 0.81) - u * 4;
    const y = shadow ? base + z * .048 : base - z * .69 + (v - .5) * (near - 1) * 124;
    const spine = 664 - (y - 850) * 6 / 146;
    return [spine + (shadow ? x + z * .12 : x * near), y];
  };
}
function lineOn(surface: Surface, points: Point[], loop = false) {
  let d = "";
  const count = points.length - (loop ? 0 : 1);
  for (let i = 0; i < count; i++) {
    const [x, y] = points[i],
      [nx, ny] = points[(i + 1) % points.length];
    const samples = Math.ceil(Math.hypot(nx - x, ny - y) * 14);
    for (let k = 0; k <= samples; k++) {
      const p = k / samples;
      const [u, v] = surface(mix(x, nx, p), mix(y, ny, p));
      d += (d ? "L" : "M") + u.toFixed(1) + " " + v.toFixed(1);
    }
  }
  return loop ? d + "Z" : d;
}
// 출발과 착지에서만 가감속해 책장이 수직으로 서는 순간의 속도를 낮춤
function turnProgress(p: number) {
  const ramp = .22;
  const t = Math.min(p, 1 - p);
  const distance = t < ramp
    ? t * t / ramp * (1 - t / (3 * ramp))
    : t - ramp / 3;
  const half = distance / (1 - 2 * ramp / 3);
  return p < .5 ? half : 1 - half;
}
const turns = [2590, 6270];
const spreads = ["plan", "sketch"];

// 한 칸의 두 삼각형이 꼭짓점을 공유한다. 그림, 활자, 밑줄 모두 같은 종이 좌표를 쓴다.
function printSurface(source: SVGElement) {
  const ns = "http://www.w3.org/2000/svg";
  const group = document.createElementNS(ns, "g");
  const defs = document.createElementNS(ns, "defs");
  source.replaceWith(group);
  group.append(defs);
  defs.append(source);
  const columns = 10, rows = 3, w = 200 / columns, h = 108 / rows;
  const stride = columns + 1;
  const pieces: { tile: SVGUseElement; index: number; x: number; y: number; sign: number }[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      for (const back of [0, 1]) {
        const x = (col + back) * w, y = (row + back) * h, sign = back ? -1 : 1;
        const clip = document.createElementNS(ns, "clipPath");
        clip.id = source.id + "-" + pieces.length;
        const triangle = document.createElementNS(ns, "path");
        // 인접 경계의 앤티앨리어싱으로 생기는 흰 실선을 방지한다.
        triangle.setAttribute("d", "M" + (x-sign*.4) + " " + (y-sign*.4) +
          "h" + sign*(w+1.4) + "l" + -sign*(w+1.4) + " " + sign*(h+2) + "Z");
        clip.append(triangle);
        defs.append(clip);
        const tile = document.createElementNS(ns, "use");
        tile.setAttribute("href", "#" + source.id);
        tile.setAttribute("clip-path", "url(#" + clip.id + ")");
        group.append(tile);
        pieces.push({tile, index: (row + back) * stride + col + back, x, y, sign});
      }
    }
  }
  const vertices: Point[] = [];
  return (surface: Surface, back: boolean, flat = 0) => {
    // 곡면을 한 번만 샘플링하고 인접한 인쇄 조각에서 같은 꼭짓점을 참조함
    for (let i = 0; i < stride * (rows + 1); i++) {
      const x = (i % stride) * w, y = Math.floor(i / stride) * h;
      const [a,b] = surface(back ? .92 - .0042*x : .08 + .0042*x, .08 + .84*y/108);
      vertices[i] = [mix(a, 434+x, flat), mix(b, 861+y, flat)];
    }
    for (const {tile, index, x, y, sign} of pieces) {
      const [tx,ty] = vertices[index], [rx,ry] = vertices[index+sign], [bx,by] = vertices[index+stride*sign];
      const a = (rx-tx)/(w*sign), b = (ry-ty)/(w*sign);
      const c = (bx-tx)/(h*sign), d = (by-ty)/(h*sign);
      tile.setAttribute("transform", "matrix("+[a,b,c,d,tx-a*x-c*y,ty-b*x-d*y].join(" ")+")");
    }
  };
}

function createBook(hero: HTMLElement) {
  const get = query(hero);
  const leaf = get("#turning-leaf"), outline = get("#leaf-profile"), shadow = get("#leaf-shadow");
  const foil = get("#turn-foil"), drawing = get("#leaf-drawing");
  const stock = get("#leaf-stock"), light = get("#leaf-light");
  const project = printSurface(drawing);
  const corners: Point[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const face = (side: "left" | "right") => {
    const note = get("#" + side + "-note"), ink = get("#" + side + "-ink");
    const back = side === "left";
    const rest = projectLeaf(back ? 1 : 0);
    const print = printSurface(ink);
    get("#" + side + "-paper").setAttribute("d", lineOn(rest, corners, true));
    let current = -1, previous = -1;
    return (index: number, flat = 0) => {
      if (current === index && previous === flat) return;
      current = index;
      previous = flat;
      show(note, back || index < spreads.length ? 1 : 0);
      show(ink, flat === 1 ? 0 : 1);
      ink.setAttribute("href", index === spreads.length ? "#page-question" :
        (back ? "#ink-" : "#page-") + spreads[index]);
      print(rest, back, flat);
    };
  };
  const left = face("left"), right = face("right");
  return (time: number) => {
    const sheet = time < turns[1] ? 0 : 1;
    const progress = turnProgress(span(time, turns[sheet], turns[sheet] + 1560));
    const lift = arc(progress);
    const active = progress > 0 && progress < 1;
    left(sheet + Number(progress === 1), glide(time,7850,8450));
    right(sheet + Number(progress > 0));
    // 종이는 끝까지 불투명하게 두고, 들리는 각도에 맞춰 빛과 그림자만 바꿈
    show(leaf, active ? 1 : 0);
    show(shadow, .22 * lift);
    if (!active) return;
    const surface = projectLeaf(progress);
    outline.setAttribute("d", lineOn(surface, corners, true));
    shadow.setAttribute("d", lineOn(projectLeaf(progress, true), corners, true));
    const back = progress >= .5;
    const index = sheet + Number(back);
    const id = index === spreads.length ? "#page-question" : (back ? "#ink-" : "#page-") + spreads[index];
    if (drawing.getAttribute("href") !== id) {
      drawing.setAttribute("href", id);
      stock.setAttribute("fill", back ? "url(#leaf-rest)" : "#fff4df");
    }
    show(light, glide(lift, 0, .82));
    const width = Math.abs(Math.cos(Math.PI * progress));
    show(drawing, glide(width, .005, .075));
    if (width > .005) project(surface, back);
    const [x, y] = surface(1, 0.5);
    foil.setAttribute("x1", "661");
    foil.setAttribute("y1", "919");
    foil.setAttribute("x2", String(x));
    foil.setAttribute("y2", String(y));
  };
}

// 모니터의 앵커와 책의 밑줄을 원화 픽셀로 지정함
const waypoints = [
  [0, 492, 907, 0],
  [1050, 612, 887, 12],
  [2040, headingCorner(0).x, headingCorner(0).y, -113],
  [2930, 204, 425, 0],
  [3450, 281, 461, 17],
  [4030, 469, 378, -42],
  [4180, 469, 378, 0],
  [4420, 566, 539, 20],
  [5320, 970, 411, 29],
  [5920, 1132, 501, -73],
  [6370, 1240, 509, -4],
  [6730, 1250, 549, 8],
  [7230, 845, 921, 48],
  [7880, 481, 953, 38],
  [8500, 597, 953, 4],
  [9200, 620, 962, 2],
];
function pointAt(time: number): Pointer {
  const next = waypoints.findIndex(([t]) => t > time);
  const i = next < 0 ? waypoints.length - 1 : Math.max(1, next);
  const [start, x, y] = waypoints[i - 1],
    [end, nx, ny, bow] = waypoints[i];
  if (time >= 2040 && time <= 2930) {
    const { x, y } = headingCorner(time);
    return { x, y, press: span(time, 2040, 2320) };
  }
  const p = glide(time, start, end);
  return {
    x: mix(x, nx, p),
    y: mix(y, ny, p) + bow * arc(p),
    angle: Math.sign(nx - x) * 13 * arc(p),
    opacity: glide(time, 70, 450),
    press: time < 5000 ? span(time, 3990, 4260) : span(time, 7210, 7470),
  };
}
export function createDesk(hero: HTMLElement) {
  const mouse = query(hero)("#desk-mouse");
  const book = createBook(hero),
    screens = createDisplays(hero);
  return (time: number, selected: number) => {
    const role = selected >= 0 ? selected : deskRoles[deskPhase(time)];
    const local = selected < 0 ? time : deskStill(role);
    // 커서가 화면 사이를 옮겨 다닐 때 손목의 짧은 이동을 책상 좌표로 축소함
    const point = pointAt(local);
    const x = -57 + (point.x - 700) * .034;
    const y = -7 + (point.y - 510) * .026 + 2 * arc(point.press ?? 0);
    mouse.setAttribute("transform", `translate(${x} ${y}) rotate(${(x + 57) * .13} 1127 805)`);
    screens(local);
    book(local);
    return { role, point };
  };
}
