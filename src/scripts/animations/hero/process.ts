/*
파일명: process.ts
경로: src/scripts/animations/hero/process.ts
목적: 질문에서 스케치와 자동화 시연을 거쳐 보고서 완료 표시를 서명에 연결함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { translate } from "../../language";
import { createStudy } from "./study";
import {
  arc,
  studyMarks,
  ballRest,
  signatureAt,
  studioDelay,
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

function trace(path: SVGPathElement, d: string, p: number) {
  path.setAttribute("d", d);
  path.setAttribute("pathLength", "1");
  path.setAttribute("stroke-dasharray", "1");
  path.style.strokeDashoffset = String(1 - p);
}

export function createProcess(hero: HTMLElement) {
  const get = query(hero);
  const thoughts = get("#thought-space"),
    title = get("#question-title"),
    typing = get("#what-if");
  const word = get("#pen-word"), penWidth = get("#pen-width"), caret = get("#type-caret"),
    suffix = get("#pen-if"), why = get("#pen-why"),
    question = get("#idea-question"),
    answer = get("#idea-answer"),
    ink = get("#highlighter");
  const branches = [...thoughts.querySelectorAll<SVGPathElement>("#threads path")];
  const scraps = [...thoughts.querySelectorAll<SVGGElement>("#papers > g")];
  const studio = get("#studio"),
    plane = get("#prototype-plane");
  const circle = get<SVGPathElement>("#circle-note");
  const circumference = circle.getTotalLength();
  const study = createStudy(hero);
  const action = get<HTMLButtonElement>(".study-switch");
  const layer = get("#study");
  // 책과 확대 화면이 같은 활자를 참조하므로 WH 뒤의 두 글자 묶음은 하나씩만 표시함
  function setHeading(next: boolean, key = 0) {
    const localized = word.querySelector("#pen-local");
    const heading = localized ? translate(next ? "Why?" : "What if?") : next ? "Why?".slice(0, key + 1) : "What if?";
    if (localized && localized.textContent !== heading) {
      localized.textContent = heading;
      localized.setAttribute("textLength", next ? "132" : "182");
    }
    if (typing.textContent !== heading) typing.textContent = heading;
    show(suffix, next ? 0 : 1);
    show(why, next ? 1 : 0);
  }
  // 지면에 나타난 커서가 선택한 종이 위를 한 바퀴 돈 후 그 종이의 모서리를 집어 듦
  function drawIdeas(
    { t, mobile, dx, dy, role }: Frame,
    cx: number,
    cy: number,
    px: number,
    py: number,
    pick: number,
  ) {
    const zoom = 1 + pick * 2.7;
    transform(
      thoughts,
      at(mix(px, cx, pick), mix(py, cy, pick), zoom, -6 * pick) + ` translate(${-px} ${-py})`,
    );
    // W에서 잠시 멈춘 뒤 커서를 글자 오른쪽으로 한 칸씩 옮김
    const erase = glide(t, 14200, 14500);
    const rewrite = glide(t, 14200, 15000);
    const next = t >= 14500;
    const key = Number(t >= 14660) + Number(t >= 14800) + Number(t >= 14960);
    setHeading(next, key);
    const edge = next ? [43, 75, 108, 132][key] : mix(182, 43, erase);
    penWidth.setAttribute("width", String(edge + 6.5));
    caret.setAttribute("x", String(edge + 2));
    show(caret, glide(t, 14120, 14200) * (1 - glide(t, 15060, 15150)));
    const typeSize = mix(mobile ? 1.23 : 1.49, mobile ? 1.1 : .955, glide(t, 14000, 14950));
    if (t >= 13400) transform(title, at(cx, cy - 50 * rewrite, typeSize));
    title.style.color = t < 13400 ? "#14213d" : "";
    title.style.transition = "color 400ms";
    transform(word, `scale(${3.84 - .54 * rewrite}) translate(${-91 + 25 * rewrite} ${-25 - 7 * rewrite})`);
    transform(ink, `scale(${1 - 50 / 182 * rewrite} 1)`);
    ink.style.strokeDashoffset = String(1 - glide(t, 11370, 12040) + erase - glide(t, 14900, 15300));
    show(question, glide(t, 14720, 15160));
    const reveal = glide(t, 15350, 15880);
    show(answer, reveal);
    transform(answer, at(0, (1 - reveal) * 15));
    const noteSize = mobile ? 1.14 : 1;
    const centers = mobile
      ? [
          [247, 304, -9],
          [757, 316, 8],
          [242, 1150, 6],
        ]
      : [
          [257, 159, -9],
          [1232, 161, 8],
          [277, 605, 7],
        ];
    centers.push([px, py, 6]);
    const focus = [3, 2, 0, 1][role];
    branches.forEach((thread, i) => {
      const time = 14300 + i * 445;
      const reach = glide(t, time, time + 610);
      const arrive = settle(t, time + 275, time + 1020, 1.12);
      const sx = i % 2 ? 1 : -1,
        sy = i < 2 ? -1 : 1;
      const [x, y, r] = centers[i];
      const bend = i === 0 || i === 3 ? 1 : -1;
      const ox = cx + sx * (mobile ? 255 : 358),
        oy = cy + sy * (mobile ? (sy > 0 ? 207 : 176) : 34);
      const path = mobile
        ? `M${ox} ${oy} Q${x} ${oy + sy * 44} ${x} ${y}`
        : `M${ox} ${oy} C${ox + sx * 94} ${oy} ${x} ${y - sy * 144} ${x} ${y}`;
      trace(thread, path, reach);
      thread.style.stroke = i === focus ? "#fca311" : "currentColor";
      if (i < 3) {
        const drift = (1 - pick) * arrive;
        const a = r + (1 - arrive) * 31 * bend + dx * drift * 3;
        transform(
          scraps[i],
          at(
            x + sx * (arrive - 1) * 172 + dx * drift * 18,
            y + sy * (arrive - 1) * 150 + dy * drift * 15,
            noteSize * arrive * (i === focus ? 1.05 : 1),
            a,
          ),
        );
      }
    });
    const press = span(t, 13980, 14430);
    const circleStart = circle.getPointAtLength(0);
    const radians = (6 * Math.PI) / 180;
    const left = px + noteSize * (Math.cos(radians) * circleStart.x - Math.sin(radians) * circleStart.y);
    const top = py + noteSize * (Math.sin(radians) * circleStart.x + Math.cos(radians) * circleStart.y);
    const approach = glide(t, 14500, 16680);
    const write = glide(t, 13750, 14190);
    const qx = cx + typeSize * (295 + 25 * write);
    return {
      opacity: glide(t, 13750, 14000),
      x: mix(qx, left, approach) + 27 * arc(approach),
      y: mix(cy, cy + 47, write) + mix(0, top - cy - 47, approach) - 175 * arc(approach),
      angle: arc(approach) * 24 + (mobile ? 32 * approach : 0),
      size: mobile ? 1.38 : 1,
      press,
    };
  }

  function make({ t, mobile }: Frame, cx: number, cy: number, px: number, py: number, pick: number): Pointer {
    const arrive = settle(t, 15910, 16680, 1.07);
    const scale = mix((mobile ? 1.14 : 1) * arrive, 1.21, pick);
    const x = mix(px + 146 * (arrive - 1), cx, pick);
    const y = mix(py + 113 * (arrive - 1), cy, pick) - 71 * arc(pick);
    const angle = (6 + 22 * (1 - arrive)) * (1 - pick);
    transform(plane, at(x, y, scale, angle));
    show(plane, 1 - glide(t, 18750, 19530));
    const draw = glide(t, 16740, 17980);
    circle.style.strokeDashoffset = String(1 - draw);
    show(circle, 1 - glide(t, 18140, 19100));
    const tip = circle.getPointAtLength(draw * circumference);
    const radians = (angle * Math.PI) / 180;
    const sx = x + scale * (tip.x * Math.cos(radians) - tip.y * Math.sin(radians));
    const sy = y + scale * (tip.x * Math.sin(radians) + tip.y * Math.cos(radians));
    const time = t + studioDelay;
    const pen = time < studyMarks[0] ? {x:sx,y:sy} : study(time, mobile, cx, cy, x, y);
    const reach = glide(t, 18380, 19530);
    const pointerX = mix(sx, pen.x, reach);
    const tilt = mobile ? 54 * glide(pointerX, 845, 977) : 0;
    return {
      x: pointerX,
      y: mix(sy, pen.y, reach) - 105 * arc(reach),
      size: mobile ? 1.38 : 1,
      angle: 12 * arc(draw) - 18 * arc(pick) + tilt + (pen.angle ?? 0),
      press: pen.press,
      opacity: pen.opacity,
    };
  }

  let printing = false;
  return (frame: Frame): Pointer | undefined => {
    const { t, mobile } = frame;
    const time = t + studioDelay;
    const cx = mobile ? 500 : 750, cy = mobile ? 745 : 395;
    const px = mobile ? 715 : 1213, py = mobile ? 1140 : 597;
    const pick = glide(t, 17980, 19530);
    const finished = time >= signatureAt + ballRest;
    // 확대 전에는 실제 책장에 찍힌 글씨만 보이고, 평면이 된 순간 같은 활자를 이어받는다.
    show(thoughts, t < 12000 ? 0 : 1 - glide(t, 18210, 19120));
    if (t < 11360 && (!printing || typing.textContent !== translate("What if?"))) {
      setHeading(false);
      penWidth.setAttribute("width","192");
    }
    printing = t < 11360;
    show(studio, finished ? 0 : glide(t, 15910, 16190));
    show(layer, time < studyMarks[0] || finished ? 0 : 1);
    if (time < studyMarks[0] || finished) action.hidden = true;
    if (printing || finished) return;

    let pointer: Pointer | undefined;
    if (t < 19120) pointer = drawIdeas(frame, cx, cy, px, py, pick);
    if (t >= 15910) {
      const pen = make(frame, cx, cy, px, py, pick);
      if (t >= 16740) pointer = pen;
    }
    return pointer;
  };
}
