/*
파일명: art-tools.mjs
경로: scripts/art-tools.mjs
목적: 도구와 개인 프로젝트의 640×358 표지 도형 및 움직일 부분을 정의함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
const ink = "var(--ink-art)";
const pop = "var(--pop-art)";
const base = "var(--base-art)";
const soft = "var(--soft-art)";

const repeat = (count, render) => Array.from({ length: count }, (_, index) => render(index)).join("");
const at = (transform, shapes) => `<g transform="${transform}">${shapes}</g>`;
const move = (motion, shapes) => `<g class="art-${motion}">${shapes}</g>`;
// 조작할 부품마다 별도 좌표계를 두어 기본 모션과 SVG 배치가 유지되도록 함
const part = (name, shapes, style = "") =>
  `<g class="tool-part tool-${name}"${style ? ` style="${style}"` : ""}>${shapes}</g>`;
const stagger = (index, ms) => `--step:${index * ms}ms`;
const edge = (colour, width) => width ? ` stroke="${colour}" stroke-width="${width}"` : "";
const shape = (d, fill = ink, width = 0, stroke = ink) =>
  `<path d="${d}" fill="${fill}"${edge(stroke, width)}/>`;
const line = (d, width = 4, stroke = ink, attrs = "") =>
  `<path d="${d}" fill="none"${edge(stroke, width)}${attrs}/>`;
const draw = (d, width = 5, stroke = pop) => line(d, width, stroke, ' class="art-draw" pathLength="1"');
const dot = (x, y, r, fill = ink, width = 0, stroke = ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${edge(stroke, width)}/>`;
const box = (x, y, w, h, fill = ink, radius = 0, width = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"${edge(ink, width)}/>`;
const ray = (x, y, r, fill = pop) => at(`translate(${x} ${y}) scale(${r / 20})`,
  shape("M0-20Q2-2 20 0Q2 2 0 20Q-2 2-20 0Q-2-2 0-20Z", fill));
const spokes = (count, d, colour, width) =>
  repeat(count, i => at(`rotate(${360 * i / count})`, line(d, width, colour)));
const arrows = (x, y, colour = ink) => at(`translate(${x} ${y})`,
  line("M0-12L12 0 0 12M17-12L29 0 17 12", 6, colour));

function bidCraft() {
  const letter =
    box(171, 89, 219, 149, soft, 5, 4) +
    box(184, 77, 219, 149, base, 5, 4) +
    box(205, 99, 70, 14) +
    line("M206 131H368M206 146H323M206 161H267", 5) +
    dot(355, 107, 15, pop, 3) + line("M347 107L353 113 364 100", 4);
  const plane =
    shape("M311 108L561 43 466 186 427 129 383 161 384 123Z", pop, 5) +
    shape("M383 161L398 119 561 43 427 129Z", ink, 3) +
    shape("M311 108L561 43 398 119Z", base, 4) +
    line("M451 141L464 161 489 122", 2);
  return line("M54 173C41 76 154 41 171 81S94 124 119 79Q151 28 275 47", 3, ink, ' stroke-dasharray="7 9"') +
    at("rotate(-6 290 212)",
      shape("M123 163L258 63Q284 45 307 60L451 163V296H123Z", ink, 4) +
      move("lift", letter) +
      shape("M123 153L287 238 451 153V292Q451 301 442 301H132Q123 301 123 292Z", pop, 5) +
      shape("M125 294L269 204Q287 193 305 204L449 294", pop, 4) +
      line("M154 288L252 226M408 288H424", 3) +
      box(250, 248, 75, 25, base, 4, 3) + line("M264 260H311", 5)) +
    move("scan", part("plane", plane)) + move("pulse", ray(525, 229, 25) + ray(556, 202, 10, ink)) +
    line("M75 237H102M62 251H99M78 265H106", 5);
}

function dataNexus() {
  const nodes = [[63, 156], [153, 78], [180, 252], [302, 64], [438, 108], [480, 264], [568, 175], [321, 293]];
  const links = "M63 156L153 78 302 64 438 108 568 175 480 264 321 293 180 252ZM153 78L180 252 302 64 480 264 438 108 321 293";
  const hub = at("translate(314 176)",
    dot(0, 0, 75, base, 5) + dot(0, 0, 62, ink) +
    move("orbit", spokes(8, "M0-54V-47", base, 4) +
      repeat(3, i => at(`rotate(${60 * i})`, `<ellipse rx="45" ry="17" fill="none"${edge(pop, 4)}/>`))) +
    dot(0, 0, 10, base));
  const network = line(links, 3) +
    line("M63 156L314 176 568 175M153 78L314 176 480 264M180 252L438 108M302 64L321 293", 6) +
    draw("M63 156L153 78 314 176 480 264 568 175", 7) +
    nodes.map(([x, y], i) => {
      const r = [22, 36, 44, 24, 39, 31, 27, 19][i];
      const node = dot(x + 4, y + 5, r) + dot(x, y, r, i % 3 === 1 ? pop : base, 4) +
        (i % 2 ? dot(x, y, r * 0.44) : shape(`M${x} ${y - r}a${r} ${r} 0 0 1 0 ${r * 2}Z`, i === 2 ? pop : ink));
      return i === 2 || i === 4 ? move("pulse", node) : node;
    }).join("");
  return part("network", network) + hub + ray(551, 72, 17) + ray(85, 268, 13, ink);
}

function dataPrep() {
  const input = dot(140, 80, 21, pop, 4) + at("rotate(16 227 63)", box(208, 44, 38, 38, ink, 4)) +
    shape("M303 97L318 55 354 89Z", base, 5) + dot(419, 64, 18, base, 5) +
    line("M406 51L432 77M406 77L432 51", 5) + at("rotate(-22 506 92)", box(484, 70, 44, 44, pop, 5, 4));
  return move("lift", part("input", input)) +
    shape("M122 125H518L378 222V250H262V222Z", ink, 4) +
    shape("M139 132H490L349 217V250H262V222Z", soft, 4) +
    shape("M136 129H448L314 221H262Z", pop, 4) +
    box(101, 112, 438, 29, base, 14, 5) + line("M131 126H242M258 126H289M474 126H509", 4) +
    line("M226 153L282 196M265 153L303 182", 5) +
    box(250, 228, 140, 27, base, 6, 5) +
    move("scan", repeat(5, i => box(175 + 56 * i, 276, 34, 34, i === 2 ? pop : base, 4, 4))) +
    move("pulse", ray(494, 225, 35) + ray(537, 188, 14, ink)) +
    line("M106 197V247M89 230L106 247 123 230M148 225V261M136 249L148 261 160 249", 5);
}

function docCraft() {
  const nib = shape("M271 237L286 165 348 135 378 171 331 222Z", pop, 5) +
    line("M271 237L318 190", 4) + dot(318, 190, 7) +
    shape("M326 133L484 43Q504 30 521 48T517 84L371 181Z", ink, 5) +
    line("M373 126L494 55", 5, base) +
    shape("M328 124L384 182 369 197 312 139Z", base, 5) +
    shape("M444 66L491 105 503 95 457 58Z", pop, 3) +
    line("M477 58L520 43Q536 38 546 52T540 81L468 132", 5) + dot(467, 133, 7);
  return at("rotate(-6 265 175)",
    box(116, 61, 294, 238, ink, 6) +
    shape("M130 48H362L427 113V286H130Z", base, 5) +
    shape("M362 48V113H427Z", soft, 4) +
    box(157, 72, 92, 16) + box(157, 103, 177, 7, pop) +
    line("M158 132H314M158 149H263M158 166H289M158 183H247M158 264H396", 4)) +
    draw("M168 257C212 243 235 191 205 209S191 273 233 235Q219 271 249 237Q250 248 271 237", 5, ink) +
    move("lift", part("pen", nib)) + move("pulse", ray(92, 124, 25) + ray(531, 224, 35, ink) + ray(561, 188, 12));
}

function dqDiag() {
  const dial = at("translate(318 232)",
    shape("M-193 0A193 193 0 0 1 193 0Z", base, 5) +
    shape("M-170 0A170 170 0 0 1 170 0H132A132 132 0 0 0-132 0Z") +
    shape("M0-170A170 170 0 0 1 170 0H132A132 132 0 0 0 0-132Z", pop, 3) +
    repeat(25, i => at(`rotate(${i * 7.5 - 90})`, line(`M0-172V${i % 4 ? -159 : -135}`, i % 4 ? 2 : 5, i < 12 ? base : ink))) +
    part("needle", move("pulse", shape("M-16-15L112-104 14 17Z", pop, 5))) +
    dot(0, 0, 29, ink) + dot(0, 0, 13, base));
  return line("M69 277H566", 4) + dial +
    box(108, 230, 420, 44, ink, 10, 4) +
    repeat(17, i => box(125 + i * 23, 242, 11, 20, i < 13 ? pop : base, 2)) +
    line("M84 306H555", 3, ink, ' stroke-dasharray="2 12"') +
    move("lift", dot(512, 102, 56) + dot(507, 96, 55, pop, 5) + line("M480 95L500 116 535 77", 11)) +
    draw("M44 176H78L91 146 111 201 129 174H151", 7, pop) + ray(123, 86, 18, ink);
}

function edgeAiot() {
  const pad = (x, y) => dot(x, y, 15, base, 5) + dot(x, y, 6, pop);
  const side = line("M223 124H185L134 73H78M222 161H138L116 139H65M220 196H128L87 237M223 233H180L128 285H92", 6) +
    draw("M78 73H134L185 124H223", 6) +
    pad(78, 73) + pad(65, 139) + pad(87, 237) + pad(92, 285) +
    repeat(4, i => box(190, 112 + 36 * i, 30, 21, pop, 3, 4));
  const antenna = repeat(3, i => {
    const r = 35 + 26 * i;
    const wave = line(`M${320 - r} ${207 - r * 0.68}q${r} ${-r} ${2 * r} 0`, 11, i === 2 ? pop : base);
    return part("wave", wave, stagger(i, 65));
  });
  return side + at("translate(640 0) scale(-1 1)", side) +
    repeat(5, i => box(233 + i * 39, 48, 18, 262, soft, 4, 4)) +
    box(208, 69, 224, 219, ink, 24, 4) + box(213, 66, 214, 212, base, 19, 4) +
    box(228, 81, 184, 182, ink, 12) + dot(243, 244, 5, base) +
    move("pulse", antenna) + dot(320, 220, 16, pop) +
    line("M386 246H399M386 237H399", 3, base) +
    move("lift", ray(160, 210, 22) + ray(491, 76, 17));
}

function marketGambit() {
  const towers = [86, 137, 109, 186].map((height, i) => {
    const x = 101 + 78 * i, y = 293 - height;
    const windows = repeat(Math.floor((height - 10) / 21), j =>
      line(`M${x + 13} ${y + 17 + j * 21}h9m10 0h9`, 7, i === 3 ? ink : base));
    return box(x, y, 55, height, i === 3 ? pop : ink, 2, 4) +
      shape(`M${x + 55} ${y}l16 11V293h-16Z`, soft, 4) + windows;
  }).join("");
  const target = dot(496, 93, 62, base, 6) + dot(496, 93, 43, pop, 5) +
    dot(496, 93, 23, base, 5) + dot(496, 93, 9);
  const route = "M71 181L208 99L269 137L365 61L446 93H493";
  return line("M59 296H572M446 280H534M460 263H534", 5) + towers +
    move("pulse", target) + line(route, 17, base) + draw(route, 9, ink) +
    dot(208, 99, 9, pop, 4) + dot(269, 137, 9, pop, 4) + dot(365, 61, 9, pop, 4) +
    part("strategy", line("M432 212L495 96", 9) +
      shape("M431 210L440 179L420 192L408 222L438 215L453 193Z", pop, 5) +
      shape("M496 94L469 116L493 129Z", ink)) + ray(124, 86, 20);
}

function motionCraft() {
  const rotor = repeat(12, i => at(`rotate(${i * 30})`,
    shape("M0-25C-8-60-9-105 24-130L60-112Q9-89 12-21Z", i % 3 ? ink : pop, 2, base)));
  const trail = repeat(10, i => {
    const radius = 23 + i * 8;
    return `<ellipse cx="${76 + 31 * i}" cy="${226 - 5 * i}" rx="${11 + 5 * i}" ry="${radius}" transform="rotate(20 ${76 + 31 * i} ${226 - 5 * i})" fill="none"${edge(ink, 3)}/>`;
  });
  return line("M69 169Q147 14 373 55M163 290Q357 380 552 248", 3, ink, ' stroke-dasharray="4 9"') +
    move("scan", trail) +
    at("translate(410 176)", dot(0, 0, 132, base, 3) + move("orbit", part("rotor", rotor)) +
      dot(0, 0, 40, pop, 4) + shape("M-10-18L20 0-10 18Z")) +
    move("pulse", ray(184, 93, 35) + ray(222, 65, 13, ink)) + arrows(555, 146);
}

function taskFlow() {
  const track = "M86 107H502C591 107 591 252 502 252H137";
  const ticket = (x, y, colour) => at(`translate(${x} ${y})`,
    box(-72, -51, 156, 118, ink, 12) + box(-79, -58, 156, 118, colour, 12, 4) +
    line("M-78-31H76", 4) + dot(-61, -44, 5) + dot(-45, -44, 5) +
    line("M-58-7H-4M-58 12H31M-58 31H10", 6));
  return line(track, 28) + line(track, 14, soft) + draw(track, 6) +
    part("ticket", ticket(140, 109, base)) + move("lift", ticket(409, 256, pop)) +
    at("translate(375 107)", move("pulse",
      shape("M-64 0L0-63 64 0 0 63Z", pop, 5) + shape("M-14-22L22 0-14 22Z"))) +
    dot(141, 252, 58, ink, 4) + dot(141, 252, 46, pop, 4, base) +
    draw("M115 251L133 269 168 232", 10, ink) +
    move("scan", arrows(241, 75)) + at("translate(279 285) rotate(180)", arrows(0, 0));
}

function webPick() {
  const globe = dot(267, 179, 136, base, 5) +
    repeat(3, i => `<ellipse cx="267" cy="179" rx="${32 + i * 36}" ry="136" fill="none"${edge(ink, 3)}/>`) +
    line("M131 179H402M151 110Q267 163 383 110M151 248Q267 195 383 248M184 71Q267 101 350 71M184 287Q267 257 350 287", 3);
  const tile = (x, y, w, colour) => box(x + 6, y + 7, w, 58, ink, 7) +
    box(x, y, w, 58, colour, 7, 4) + dot(x + 24, y + 29, 11) +
    line(`M${x + 46} ${y + 22}h${w - 62}m-${w - 62} 14h${w - 84}`, 4);
  return at("rotate(-17 267 179)", globe) +
    move("lift", tile(57, 118, 137, pop) + tile(385, 65, 142, soft)) +
    tile(303, 159, 183, pop) +
    move("pulse", part("cursor", shape("M426 184L566 241 506 254 538 296 512 314 478 268 449 311Z", ink, 5, base) +
      line("M450 212L500 232", 4, base))) +
    line("M424 132V147M373 197H390M390 146L400 158", 5) + ray(91, 256, 28);
}

function webSpec() {
  const ruler = box(106, 52, 427, 41, pop, 4, 4) +
    repeat(34, i => line(`M${121 + i * 12} 92v-${i % 5 ? 10 : 24}`, 3));
  const frame = box(106, 112, 427, 176, base, 8, 5) + line("M107 146H532M243 146V287", 4) +
    dot(126, 129, 5) + dot(142, 129, 5) + dot(158, 129, 5) +
    box(124, 163, 100, 39, ink, 4) + line("M125 221H219M125 235H182M125 258H204", 5);
  return ruler + frame + box(264, 167, 243, 98, soft, 0, 2) +
    line("M264 265L314 167M459 265L507 167", 2) +
    draw("M264 265C314 106 459 327 507 167", 7, ink) +
    dot(314, 167, 7, pop, 3) + dot(459, 265, 7, pop, 3) +
    [[264, 167], [507, 167], [264, 265], [507, 265]].map(([x, y]) => box(x - 7, y - 7, 14, 14, base, 0, 3)).join("") +
    move("scan", part("guide", line("M353 37V315", 4, pop) + shape("M340 35H366L353 54Z") + dot(353, 216, 10, pop, 3))) +
    line("M77 52V288M63 52H91M63 288H91M564 112V288M552 112H576M552 288H576", 3) +
    move("pulse", dot(531, 255, 46, pop, 5) + line("M508 257L525 272 555 237", 8));
}

function quantTrade() {
  const candles = [[216, 47], [180, 74], [198, 45], [120, 78], [117, 39], [145, 62], [193, 49], [145, 49], [93, 64], [65, 38]];
  const graph = candles.map(([y, h], i) => {
    const x = 99 + i * 47;
    const candle = line(`M${x} ${y - 24}v${h + 43}`, 3) +
      box(x - 13, y, 26, h, [1, 3, 7, 8, 9].includes(i) ? pop : ink, 3, 4);
    return part("candle", i === 8 || i === 9 ? move("lift", candle) : candle, stagger(i, 14));
  }).join("");
  return repeat(5, i => line(`M63 ${77 + i * 47}H568`, 2, ink, ' stroke-dasharray="1 10"')) +
    line("M64 49V298H584M49 77H63M49 171H63M49 265H63", 4) +
    graph + line("M78 197L254 70 382 160 540 44", 14, base) +
    draw("M78 197L254 70 382 160 540 44", 6, ink) +
    shape("M551 37L533 82 509 48Z") +
    move("pulse", dot(506, 238, 69, ink) + dot(496, 232, 68, pop, 5) +
      dot(496, 232, 53, "none", 3) + line("M474 251V237M496 251V222M518 251V205", 12));
}

function modelForge() {
  const layer = (y, colour) => at(`translate(320 ${y})`,
    shape("M-153 0L0-59 153 0V22L0 81-153 22Z", ink, 4) +
    shape("M-153 0L0 59V81L-153 22Z", soft, 4) +
    shape("M-153 0L0-59 153 0 0 59Z", colour, 4) +
    line("M39 55L89 36M104 30L130 20", 4, base) +
    line("M-138 17L-122 23M-110 27L-94 33", 3));
  const circuit = line("M244 104L320 77 395 104 320 131ZM320 77V131M244 104H395", 3) +
    [[244, 104], [320, 77], [395, 104], [320, 131]].map(([x, y]) => dot(x, y, 10, base, 3)).join("") +
    dot(320, 104, 15);
  return line("M91 179H549M320 46V305", 3, ink, ' stroke-dasharray="6 8"') +
    layer(235, base) + part("layer", layer(170, soft), "--spread:-67px") +
    part("layer", move("lift", layer(104, pop) + circuit), "--spread:67px") +
    move("pulse", shape("M67 167L99 149 131 167V202L99 220 67 202Z", pop, 4) +
      line("M67 167L99 185 131 167M99 185V220", 4)) +
    at("translate(537 178)", move("orbit", dot(0, 0, 35, ink) + spokes(8, "M0-46V-31", ink, 13) +
      dot(0, 0, 16, base) + dot(0, 0, 8, pop))) +
    ray(478, 61, 21) + ray(151, 270, 21, ink);
}

function toolkit() {
  const wrench = shape("M-28-89L-28 129Q-28 155 0 155Q28 155 28 129V-89Q80-126 30-182V-123H-30V-182Q-80-126-28-89Z", base, 6) +
    line("M-13-68V86M13-68V86", 4) + dot(0, 126, 13, pop, 4);
  const driver = shape("M-12-52V-132L-21-154-11-184H11L21-154 12-132V-52Z", soft, 5) +
    box(-42, -47, 84, 203, pop, 38, 5) + box(-49, -58, 98, 27, ink, 12) +
    line("M-21 0V109M0 0V125M21 0V109", 7) +
    line("M-36-46H36", 4, base);
  const nut = shape("M-41 0L-21-36H21L41 0 21 36H-21Z", pop, 5) + dot(0, 0, 18, base, 5);
  return part("handle", at("translate(322 183) rotate(52)", wrench), "--swing:30deg") +
    part("handle", move("lift", at("translate(305 180) rotate(-52)", driver)), "--swing:-30deg") +
    at("translate(106 219)", move("orbit", nut)) +
    at("translate(531 118) scale(.78)", move("orbit", nut)) +
    line("M129 107L85 91M146 82L126 58M481 245L528 237M491 265L525 277", 5) +
    move("pulse", ray(314, 68, 30) + ray(369, 297, 18, ink));
}

function cast() {
  const fork = "M85 178H201C320 178 280 74 397 74H519M198 178C320 178 280 284 397 284H519";
  const socket = (x, y) => dot(x, y, 36, base, 5) + dot(x, y, 20) + dot(x, y, 9, pop);
  return line(fork, 47) + line(fork, 35, soft) +
    line("M104 178H519", 47) + line("M104 178H519", 35, pop) +
    draw("M146 178H201C320 178 280 74 397 74H528", 8, ink) +
    line("M235 184C317 204 305 284 397 284H528", 4, ink, ' stroke-dasharray="4 12"') +
    repeat(3, i => at(`translate(464 ${74 + 105 * i})`,
      part("route", shape("M-26-33L21 0-26 33Z", i === 1 ? pop : ink, 4), `--lane:${(1 - i) * 65}px`))) +
    socket(547, 74) + socket(547, 284) + move("pulse", socket(547, 179)) +
    move("scan", arrows(355, 178)) +
    at("translate(120 178)", dot(0, 0, 78, ink, 4) + dot(0, 0, 64, base, 3) +
      move("orbit", spokes(12, "M0-53V-46", ink, 4) +
        shape("M0-43L18 0 0 43-18 0Z", pop, 3) + shape("M0 43L-18 0H18Z")) +
      dot(0, 0, 9, base, 4)) +
    ray(222, 65, 25) + ray(184, 284, 17, ink);
}

const posters = new Map([
  ["bid-craft", bidCraft],
  ["data-nexus", dataNexus],
  ["data-prep", dataPrep],
  ["doc-craft", docCraft],
  ["dq-diag", dqDiag],
  ["edge-aiot", edgeAiot],
  ["market-gambit", marketGambit],
  ["motion-craft", motionCraft],
  ["task-flow", taskFlow],
  ["web-pick", webPick],
  ["web-spec", webSpec],
  ["quant-trade", quantTrade],
  ["model-forge", modelForge],
  ["toolkit", toolkit],
  ["cast", cast],
]);

// 배경과 색상은 공통 표지가 소유하고, 매핑되지 않은 주소는 다른 표지로 넘김
export function toolArt(slug) {
  const render = posters.get(slug);
  if (!render) return "";
  return `<g fill="${ink}" stroke-linejoin="round" stroke-linecap="round">${render()}</g>`;
}
