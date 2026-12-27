/*
=============================================================================
파일명: art-demos.mjs
경로: scripts/art-demos.mjs
목적: 공개 프로젝트의 640×358 표지 안쪽 도형과 독립 모션 대상을 제공함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
=============================================================================
*/
const ink = "var(--ink-art)";
const pop = "var(--pop-art)";
const base = "var(--base-art)";
const soft = "var(--soft-art)";

const group = (content, attrs = "") => `<g${attrs}>${content}</g>`;
const place = (x, y, content, rotation = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rotation})">${content}</g>`;
const box = (x, y, w, h, fill = base, radius = 8, stroke = ink, width = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const circle = (x, y, r, fill = base, stroke = ink, width = 4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const line = (d, width = 5, stroke = ink, attrs = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${attrs}/>`;
const shape = (d, fill = ink, stroke = ink, width = 4) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
const draw = (d, width = 5, stroke = pop) =>
  line(d, width, stroke, ' class="art-draw" pathLength="1" stroke-dasharray="1"');
const motion = (name, content) => group(content, ` class="art-${name}"`);
const hover = (slug, content) => group(content, ` class="demo-part demo-hover-${slug}"`);
const rays = (x, y, size = 18, fill = pop) => place(x, y,
  shape(`M0-${size}Q2-2 ${size} 0Q2 2 0 ${size}Q-2 2 -${size} 0Q-2-2 0-${size}Z`, fill, fill, 0));
const poster = content => group(content,
  ` fill="${ink}" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`);

const demos = {
  "ai-audit": poster(
    box(70, 72, 229, 222, base, 8, ink, 5) +
    box(91, 95, 110, 15, ink, 3, ink, 0) +
    line("M92 129H274M92 145H242", 5, soft) +
    [0, 1, 2, 3].map(i => box(94, 169 + i * 25, 13, 13, i === 2 ? pop : soft, 2, ink, 2) +
      line(`M121 ${176 + i * 25}H${i % 2 ? 237 : 268}`, 5, ink)).join("") +
    draw("M106 169L111 175 120 163", 3, base) +
    hover("ai-audit", motion("lift", shape("M397 55L530 105V194Q530 267 397 310Q264 267 264 194V105Z", ink, ink, 4) +
      shape("M397 73L512 116V192Q512 251 397 289Q282 251 282 192V116Z", base, pop, 5) +
      shape("M397 99L490 132V191Q490 235 397 268Q304 235 304 191V132Z", soft, ink, 3) +
      draw("M345 188L382 224 451 157", 13, pop))) +
    motion("orbit", place(397, 180, circle(0, 0, 10, pop, ink, 3) +
      circle(0, 0, 40, "none", soft, 3) + circle(0, -40, 7, pop, ink, 2) + circle(35, 20, 7, ink, base, 2))) +
    rays(87, 286, 16, pop)
  ),

  "haevoyage": poster(
    shape("M45 276L139 183 194 235 281 115 344 193 431 90 595 276Z", soft, ink, 5) +
    shape("M45 276L139 183 177 219 125 276Z", base, ink, 3) +
    shape("M194 235L281 115 325 170 267 276Z", base, ink, 3) +
    shape("M344 193L431 90 480 146 404 276Z", pop, ink, 4) +
    line("M50 294H590", 6) +
    draw("M69 264Q142 258 180 219T270 214Q328 216 357 169T445 148Q511 142 563 84", 7, ink) +
    [69, 180, 270, 357, 445, 563].map((x, i) => circle(x, [264, 219, 214, 169, 148, 84][i], i === 5 ? 12 : 7, i === 5 ? pop : base, ink, 3)).join("") +
    hover("haevoyage", motion("lift", place(272, 192, circle(0, 0, 17, ink, ink, 2) +
      shape("M-13 16L-24 51 0 43 21 54 14 17Z", pop, ink, 3) +
      line("M-9 25L10 29M-10 36L8 39", 4, base)))) +
    motion("orbit", place(531, 101, circle(0, 0, 37, base, ink, 4) +
      line("M0-25V0L18 13", 5, pop) + circle(0, 0, 4, ink, ink, 1))) +
    rays(113, 89, 22, pop) + rays(584, 234, 14, ink)
  ),

  "algo-play": poster(
    box(62, 57, 326, 246, base, 11, ink, 5) +
    [0, 1, 2, 3].map(i => line(`M${92 + i * 74} 79V280`, 2, soft)).join("") +
    [0, 1, 2, 3].map(i => line(`M82 ${105 + i * 49}H370`, 2, soft)).join("") +
    draw("M97 246L140 246 140 197 214 197 214 148 288 148 288 100 354 100", 7, pop) +
    [ [97, 246], [140, 197], [214, 148], [288, 100], [354, 100] ].map(([x, y], i) => circle(x, y, i === 4 ? 12 : 8, i === 4 ? pop : base, ink, 3)).join("") +
    motion("pulse", place(493, 183,
      circle(0, 0, 82, ink, ink, 3) + circle(0, 0, 72, soft, base, 3) +
      hover("algo-play",
      shape("M-45-24Q-62-41-35-57L-13-58 0-40 14-58 37-57Q61-39 44-24L39 19Q34 50 0 58Q-34 50-39 19Z", pop, ink, 4) +
      circle(-21, -3, 5, base, ink, 2) + circle(21, -3, 5, base, ink, 2) +
      line("M-13 25H13M0 12V38", 5, base)))) +
    motion("orbit", place(504, 78, circle(0, 0, 20, base, ink, 3) + shape("M-6-15L15-6 6 15-15 6Z", pop, ink, 2))) +
    rays(425, 286, 18, pop)
  ),

  "tech-handbook": poster(
    shape("M71 85Q172 61 308 93V286Q180 258 71 287Z", ink, ink, 4) +
    shape("M76 73Q176 50 308 81V270Q180 242 76 271Z", base, pop, 4) +
    hover("tech-handbook", shape("M308 81Q441 50 564 73V271Q440 242 308 270Z", soft, ink, 4) +
      [0, 1, 2, 3, 4].map(i => line(`M342 ${115 + i * 28}Q438 ${91 + i * 28} 536 ${111 + i * 28}`, 4, i === 1 ? pop : ink)).join("")) +
    line("M308 82V270", 6, ink) +
    [0, 1, 2, 3, 4].map(i => line(`M101 ${111 + i * 28}Q187 ${93 + i * 28} 273 ${117 + i * 28}`, 4, i === 2 ? pop : ink)).join("") +
    motion("lift", shape("M242 83L277 88V157L242 150Z", pop, ink, 3) + shape("M245 88L269 91V144L245 140Z", base, base, 1)) +
    draw("M133 218Q182 192 231 219T300 217T375 217", 6, pop) +
    motion("orbit", place(528, 78, circle(0, 0, 24, pop, ink, 3) + line("M-8 0H8M0-8V8", 3, base))) +
    rays(81, 59, 13, pop)
  ),

  "problem-solving": poster(
    box(61, 67, 234, 224, soft, 12, ink, 5) +
    line("M82 111H272M82 269H272M98 84V274M258 84V274", 3, base) +
    shape("M129 126H170V168H212V209H170V251H129V209H87V168H129Z", pop, ink, 4) +
    circle(150, 189, 9, base, ink, 3) +
    hover("problem-solving", motion("scan", place(394, 175,
      shape("M-68-61Q-26-104 19-74T60-9Q60 40 17 61T-60 23Q-81-19-68-61Z", base, ink, 6) +
      circle(-5, -9, 46, soft, pop, 7) + line("M31 27L91 87", 16, ink) +
      draw("M-35-13H26M-35 5H7M-35 23H16", 4, ink)))) +
    draw("M295 174H330", 6, pop) +
    motion("lift", place(515, 255,
      circle(0, 0, 41, ink, ink, 4) + circle(0, 0, 29, pop, base, 3) +
      line("M-13 0H13M0-13V13", 5, base))) +
    rays(530, 76, 22, pop)
  ),

  // WebDemos는 개별 데모인 판의 표지를 사용함
  "web-demos": poster(
    place(274, 183, hover("web-demos",
      shape("M-135-127L103-116 143 101-107 131Z", ink, ink, 4) +
      shape("M-155-137L86-128 127 88-125 118Z", base, pop, 5) +
      shape("M-134-111L68-105 87-6-119 2Z", pop, ink, 4) +
      circle(-70, -57, 36, soft, ink, 3) +
      shape("M-20-91L72-84 82-17-9-24Z", ink, ink, 3) +
      line("M-106 30L83 23M-104 46L51 39M-100 63L72 56", 6, ink) +
      draw("M-119 92Q-62 65-2 86T117 68", 7, pop))) +
    motion("scan", box(421, 76, 8, 212, pop, 4, pop, 0)) +
    motion("pulse", circle(497, 103, 31, pop, ink, 4) + circle(497, 103, 13, base, ink, 3)) +
    motion("orbit", place(518, 254, circle(0, 0, 22, base, ink, 3) +
      shape("M0-16L5-5 17 0 5 5 0 17-5 5-17 0-5-5Z", pop, ink, 2))) +
    rays(116, 76, 17, ink)
  ),
};

export function demoArt(slug) {
  return Object.prototype.hasOwnProperty.call(demos, slug) ? demos[slug] : "";
}
