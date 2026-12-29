/*
파일명: expertise-owl.ts
경로: scripts/expertise-owl.ts
목적: About SVG의 얼굴과 날개에 장면별 시선, 발화와 손동작을 적용함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-30
*/

import { cycle, hold, ramp, owlPose, portraitScale, portraitTop, walkDistance } from "../src/scripts/animations/film-layout";

const { sin, cos, PI } = Math;
const round = (n: number) => Math.round(n * 1000) / 1000;
const rotate = (angle: number, x: number, y: number) => `rotate(${round(angle)} ${x} ${y})`;
const move = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;
const scale = (x: number, y = x) => `scale(${round(x)} ${round(y)})`;
const paper = "#fff6e5", gold = "#fca311", ink = "#14213d";

// 윗깃이 외곽 전체를 만들고 안쪽 깃과 금색 결은 이 외곽 안에서만 움직임
function plumage(outline: string, lining: string, accent = "") {
  return `<path d="${outline}" fill="url(#owl-mantle)" stroke="${ink}" stroke-width="4.5"/>
    <path d="${lining}" fill="${paper}" stroke="none"/>
    ${accent ? `<path d="${accent}" fill="${gold}" stroke="none"/>` : ""}`;
}

// About의 접힌 자세에서 아래로 펼치기, 설명하기, 인사하기 순으로 같은 깃 끝을 추적함
function greetingWing(right: Element) {
  const folded = Array.from(right.children, path => path.getAttribute("d")!);
  const poses = [folded, [
    "M224 134C263 145 263 176 269 195C275 218 256 222 243 207C224 185 222 168 225 147",
    "M231 165C232 181 238 198 247 208C256 218 268 215 266 205C265 193 259 185 254 181Q256 187 255 191C252 179 244 170 238 167Q241 173 240 178Q237 170 231 165Z",
    "M258 209Q250 203 246 193Q247 204 255 211Q259 213 258 209Z",
  ], [
    "M224 134C260 139 265 163 293 163C315 163 312 184 290 190C265 197 236 187 225 165",
    "M245 175C258 188 275 192 291 187C304 183 309 172 299 170C289 168 279 169 271 171Q277 172 281 175C268 171 257 168 251 165Q254 171 259 175Q251 172 245 175Z",
    "M298 176Q287 182 274 181Q287 185 298 180Q301 178 298 176Z",
  ], [
    "M224 134C261 152 268 114 286 101C305 87 318 108 305 133C292 158 258 178 225 167",
    "M249 167C268 166 291 153 303 130C311 113 305 99 297 106C288 112 282 122 280 133Q286 128 289 127C281 139 269 146 258 149Q263 151 270 150Q261 159 249 167Z",
    "M300 112Q300 126 288 139Q302 131 304 115Q304 110 300 112Z",
  ]];
  if (folded.length !== 3) throw Error("About 날개의 외곽, 안쪽 깃, 깃결 확인 필요");
  const numbers = /-?\d+(?:\.\d+)?/g;
  const coords = poses.map(paths => paths.map(path => path.match(numbers)!.map(Number)));
  for (const paths of poses) {
    if (paths.some((path,i) => path.replace(numbers,"#") !== folded[i].replace(numbers,"#"))) {
      throw Error("인사 동작과 About 날개의 제어점 확인 필요");
    }
  }
  return (t: number, typing: number) => {
    const wave = 1-hold(t,2.02,29.56,1.21);
    const explain = hold(t,5.08,6.6,.92)+hold(t,21.51,23.42,1.02);
    const lift = 3*wave + 2*explain;
    const frame = Math.min(2, Math.floor(lift));
    const flick = wave*hold(t,.08,32.14,.78)*(7*cycle(t,7.1)+3*cycle(t,3.8));
    // 자세를 지날 때도 속도가 연속이 되도록 인접한 네 점으로 접선을 구함
    const u = lift-frame;
    const draw = (i: number) => {
      let j = 0;
      return folded[i].replace(numbers, () => {
        const a = coords[frame][i][j], b = coords[frame+1][i][j];
        const from = (b-coords[Math.max(0,frame-1)][i][j])/2;
        const to = (coords[Math.min(3,frame+2)][i][j]-a)/2;
        j++;
        return String(round(a + (b-a)*u*u*(3-2*u) + u*(1-u)*((1-u)*from-u*to)));
      });
    };
    const press = (1-Math.min(1,lift))*typing;
    right.setAttribute("transform", move(-5*press,-7)+rotate(flick + (1-Math.min(1,lift))*(6-8*typing),244,160));
    right.innerHTML = plumage(draw(0), draw(1), draw(2));
  };
}

// 축은 종이를 쥔 날개와 펜을 쥔 날개에 각각 두고 펜촉이 도표를 따라가도록 함
function presentSketch(t: number, note: number, shoulder: number) {
  const compare = hold(t,5.33,7.75) + hold(t,15.03,17.96);
  const sweep = hold(t, 15.85, 17.28, .65);
  const choose = hold(t, 19.03, 21.31, .64);
  const tap = hold(t, 19.53, 19.89, .22);
  const x = 81 - 50*compare - 9*sweep + 3*note - 17*choose - 8*tap;
  const y = 177 - 21*compare - 9*sweep + 3*cycle(t,3) - 28*choose - 7*tap;
  const arc = hold(t,5.45,7.86,.62) + hold(t,15.15,18.07,.62);
  const angle = -23 - 50*arc - 7*sweep - 40*choose + (1-choose)*4*cycle(t,2.8);
  const show = hold(t,27.65,30.9,.94);
  const rise=9*(note+show);
  const grip=216+6*note-5*show;
  // 펜이 멀어져도 깃 끝과 밝은 무늬가 함께 따라가도록 펜을 원점으로 삼음
  const reach = (81-x)/59;
  const bend = 11*(compare+choose) + 5*tap;
  const penWing = plumage(
    `M${117+shoulder} 139 C${104+shoulder} 154 ${x+21} ${y-18} ${x-2} ${y-14}
      C${x-21} ${y-9} ${x-12} ${y+11} ${x+4} ${y+16}
      C${x+25} ${y+20} ${116+shoulder} 180 ${119+shoulder} 143`,
    `M${x+1} ${y-5} Q${x+15} ${y-3} ${x+22+19*reach} ${y-14+bend}
      Q${x+22+16*reach} ${y-8+bend} ${x+17+16*reach} ${y-3+bend}
      Q${x+23+20*reach} ${y-4+bend} ${x+25+25*reach} ${y-10+bend}
      Q${x+24+25*reach} ${y-4+bend} ${x+22+20*reach} ${y+1+bend}
      Q${x+27+25*reach} ${y+bend} ${x+27+33*reach} ${y-5+bend}
      C${x+23+33*reach} ${y+6+bend} ${x+15+12*reach} ${y+17+bend*.4} ${x+4} ${y+13}
      Q${x-11} ${y+7} ${x+1} ${y-5}Z`);
  const pagesWing = plumage(
    `M222 130 C254 146 268 ${183-rise} ${grip+12} ${206-rise}
      C${grip-6} ${215-rise} ${grip-16} ${198-rise} ${grip-3} ${189-rise}
      C${grip+13} ${178-rise} 238 169 216 135`,
    `M235 ${162-rise} C236 ${176-rise} ${grip+12} ${181-rise} ${grip-1} ${192-rise}
      C${grip-12} ${201-rise} ${grip-2} ${210-rise} ${grip+10} ${204-rise}
      Q${grip+28} ${195-rise} 245 ${178-rise} Q241 ${182-rise} 237 ${183-rise}
      Q245 ${172-rise} 241 ${162-rise} Q240 ${166-rise} 238 ${169-rise}Z`,
    `M${grip-1} ${199-rise} Q${grip+11} ${193-rise} 232 ${184-rise}
      Q${grip+14} ${197-rise} ${grip+2} ${202-rise} Q${grip-2} ${203-rise} ${grip-1} ${199-rise}Z`);
  return `
    ${penWing}
    <g transform="${move(x,y)} ${rotate(angle,0,0)}" stroke-width="4">
      <rect x="-9" y="-43" width="18" height="72" rx="7" fill="${ink}"/>
      <path d="M-3 -38V22" stroke="${gold}" stroke-width="6"/>
      <path d="M-8 -44L-11 -56 0 -79 11 -56 8 -44Z" fill="${gold}"/>
      <path d="M0 -76V-57" stroke-width="2.5"/>
      <circle cy="-56" r="2" stroke="none" fill="${ink}"/>
      <path d="M-10 -42H10V-35H-10Z M-9 18H9V24H-9Z" fill="${paper}"/>
      <path d="M12 -11Q-11 -16 -14 -6Q-18 11 -4 13Q15 15 13 4Q18 -2 12 -11"/>
      <path d="M13 2Q6 -1 -3 0" stroke-width="3" fill="none"/>
    </g>
    <g transform="${move(11+shoulder,12)} ${scale(.915,.947)}">
      <g transform="${move(3+4*note-5*show,-2+note-9*show)} ${rotate(10-13*note-11*show,211,188)}" stroke-width="4">
        <rect x="153" y="156" width="65" height="78" rx="5" fill="${gold}" transform="rotate(-14 185 195)"/>
        <rect x="166" y="148" width="65" height="81" rx="5"/>
        <path d="M177 161H209M177 171H197" stroke-width="3"/>
        <path d="M174 212V198H181V212ZM185 212V191H192V212ZM196 212V180H203V212Z" fill="${gold}" stroke-width="3"/>
      </g>
      ${pagesWing}
    </g>`;
}

// 책등을 세로 회전축으로 삼아 두 표지와 종이의 두께, 인쇄 무늬를 같은 원근으로 투영함
function openBook(t: number, offer: number) {
  const turn = ramp(t-8.52,1.74) + ramp(t-17.06,1.86);
  const phase = turn % 1, curl = sin(PI*phase);
  const lift = hold(t,7.99,9.16,.61) + hold(t,16.54,17.81,.62);
  const catchPage = hold(t,9.4,10.31,.49) + hold(t,18.04,19.03,.54);
  const c = cos(PI*offer), s = sin(PI*offer);
  const width = 68, halfHeight = 32, thickness = 9;
  const centerY = 205 - 9*offer - 6*s + 1.3*cycle(t,2.4);
  const tilt = -1.8*curl + (1-offer)*cycle(t,1.3);
  const project = (x:number, y:number, depth:number) => {
    const z = depth - .14*Math.abs(x);
    const distance = x*s + z*c;
    const k = 500/(500-distance);
    return [round((x*c-z*s)*k), round((y-.075*Math.abs(x)+.112*distance)*k)];
  };

  const half = (side: number) => {
    // 표지과 내지의 좌우 방향이 바뀌는 시점은 양쪽 책장이 벌어진 각도만큼 차이남
    const corner = (u:number, depth:number) => project(side*u,0,depth)[0];
    const outside = side*(corner(width,0) - corner(0,0)) >= 0;
    const face = outside ? 0 : -thickness;
    const point = (u:number, v:number, d=face) => project(side*u,v,d).join(" ");
    const panel = (depth:number) => [point(0,-halfHeight,depth),point(width,-halfHeight,depth),
      point(width,halfHeight,depth),point(0,halfHeight,depth)];
    const front = panel(face), back = panel(-thickness-face);
    const polygon = (points:string[], fill:string, stroke:number) =>
      `<path d="M${points.join("L")}Z" fill="${fill}" stroke-width="${stroke}"/>`;
    const edge = back.map((p,i) => {
      const j = (i+1)%4;
      return polygon([p,back[j],front[j],front[i]], i===3 ? gold : paper, 2.5);
    }).join("");
    const line = (a:number,b:number,y:number) => `M${point(a,y)}L${point(b,y)}`;
    const badge = () => Array.from({length:32},(_,i) => {
      const angle = PI*i/16;
      return point(34+16*cos(angle), -1+16*sin(angle));
    });
    const print = outside ? `
      ${polygon([point(7,-25),point(61,-25),point(61,25),point(7,25)],"none",2.2)}
      ${side < 0
        ? `<path d="${line(21,47,0)}M${point(34,-13)}L${point(34,13)}M${point(25,-9)}L${point(43,9)}M${point(25,9)}L${point(43,-9)}" stroke-width="4.7"/>`
        : `<path d="${line(15,39,-7)}${line(15,48,1)}${line(15,34,9)}" stroke-width="3"/>`}`
      : side < 0 ? `
        ${polygon(badge(),gold,3.4)}
        <path d="M${point(26,-1)}L${point(32,5)}L${point(42,-7)}" fill="none" stroke-width="4.5"/>`
      : `<path d="${line(11,39,-16)}${line(11,51,-6)}${line(11,35,15)}" stroke-width="3.2"/>
         <path d="${line(11,46,4)}" stroke="${gold}" stroke-width="5"/>`;
    const bookmark = side<0 ? "" : polygon([point(44,-32),point(54,-32),point(54,-15),
      point(49,-19),point(44,-15)],outside ? ink : gold,2.1);
    const visible = ramp(Math.abs(corner(width,face)-corner(0,face))-2,19);
    return `${edge}${polygon(front,outside ? gold : paper,3.7)}
      <g opacity="${visible}">${print}${bookmark}</g>`;
  };

  // 읽는 중에만 책등 뒤로 종이를 한 장씩 넘김
  const pageX = -width*cos(phase*PI);
  const sheet = curl ? `<path d="M0 -33Q${pageX*.48-18*curl} ${-38-12*curl} ${pageX} ${-40-14*curl}
    V-13L0 -5Z" fill="${paper}" stroke-width="3.2" opacity="${ramp(curl,.24)}"/>` : "";

  // 어깨를 몸통에 고정하고 책이 옆을 향할 때 한쪽 끝깃이 아래를 받치며 반대편은 모서리를 다시 잡음
  const edges = [-width,0,width].flatMap(x => [project(x,0,0)[0],project(x,0,-thickness)[0]]);
  const grip = (side: number, raised: number) => {
    const edge = Math.max(...edges.map(x => side*x));
    const x = Math.hypot(edge,(side<0 ? 13 : 15)*s);
    const y = 1 - 17*raised + (side<0 ? 25 : 3)*s*s;
    const root = 132-centerY-y;
    const id = side < 0 ? "left-grip" : "right-grip";
    const wing = plumage(
      `M${51-x} ${root} C${75-x} ${root+9} ${86-x} ${root+42} 20 -4
        C20 14 7 23 -10 19 C-23 16 -23 4 -10 1
        C1 -2 1 -10 -1 -18 Q${64-x} ${root+33} ${44-x} ${root+4}`,
      "M3 -13C5 -4 -2 1 -9 4C-20 8 -18 15 -9 16C2 18 11 13 13 6Q9 9 6 8Q14 2 13 -8Q11 -5 8 -3Q9 -9 3 -13Z",
      "M-12 10Q-4 11 3 4Q-1 13 -10 13Q-13 13 -12 10Z");
    const position = scale(side,1) + move(x,y);
    return {
      back: `<g transform="${position}"><g id="${id}">${wing}</g></g>`,
      front: `<g transform="${position}">
        <clipPath id="${id}-over"><path d="M-24 -13Q0 -9 7 -21H24V24H-24Z"/></clipPath>
        <use href="#${id}" clip-path="url(#${id}-over)"/>
      </g>`,
    };
  };
  const left = grip(-1,lift), right = grip(1,catchPage);
  return `<g transform="${move(169,centerY)}${rotate(tilt,0,0)}">
    ${left.back}${right.back}${sheet}${half(-1)}${half(1)}
    ${left.front}${right.front}
  </g>`;
}

export function animatePortrait(source: string, mark: string) {
  const xml = new DOMParser().parseFromString(
    source.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '), "image/svg+xml");
  const root = xml.documentElement;
  const find = (selector: string) => {
    const node = root.querySelector(selector);
    if (!node) throw Error("About 원화 확인 필요 " + selector);
    return node;
  };
  const transform = (el: Element, value: string) => el.setAttribute("transform", value);
  const serializer = new XMLSerializer();
  const markNode = new DOMParser().parseFromString(
    mark.replace("<symbol ", '<symbol xmlns="http://www.w3.org/2000/svg" '), "image/svg+xml");
  find("defs").prepend(xml.importNode(markNode.documentElement, true));
  // 복제본에서 헤드밴드, 양쪽 이어컵과 마이크만 분리함
  root.querySelectorAll('.owl-headset, .owl-head > path[fill="none"], .owl-head > g:not(.owl-eyes), .owl-head > path:last-child')
    .forEach(el => el.remove());
  const crown = find('.owl-head > path[fill="#fca311"]');
  const mask = find(".owl-head > path:not([fill])");
  const headGroup = find(".owl-head");
  const skull = find(".owl-skull");
  const temple = xml.createElementNS(root.namespaceURI, "path");
  temple.setAttribute("fill", "#29466d");
  temple.setAttribute("stroke", "none");
  temple.setAttribute("d","M234 67C252 90 239 126 201 136Q234 108 234 67Z");
  skull.after(temple);
  const chest = find(".owl-chest");
  const breast = find(".owl-breast");
  const jaw = find(".owl-jaw");
  const beak = find(".owl-jaw + path");
  const left = find(".owl-left"), right = find(".owl-right");
  const greet = greetingWing(right);
  const keys = [find(".key-left"), find(".key-right")];
  const stars = [find(".spark-a"), find(".spark-b")];
  const desk = find('path[d^="M12 247H308"]').parentElement!;
  const seated = [desk, desk.nextElementSibling!, find(".owl-keyboard"),
    left.parentElement!, find('path[d^="M42 233L19"]'),find('path[d^="M29 156H139"]'),find('use[href="#mark"]')];
  const pose = xml.createElementNS(root.namespaceURI, "g");
  const feet = xml.createElementNS(root.namespaceURI, "g");
  desk.before(feet);
  desk.before(pose);
  left.parentElement!.removeAttribute("transform");
  const eyes = find(".owl-eyes");
  const irises = find("#owl-irises");
  const pupils = find(".owl-eyes > g");
  const halves = [137, 201].map((cx, i) => {
    const eye = xml.createElementNS(root.namespaceURI, "g");
    const clip = irises.cloneNode(true) as Element;
    clip.id = "eye-" + i;
    clip.children[1 - i].remove();
    find("defs").append(clip);
    const iris = pupils.cloneNode(true) as Element;
    iris.setAttribute("clip-path", "url(#" + clip.id + ")");
    const aperture = xml.createElementNS(root.namespaceURI, "clipPath");
    aperture.id = "blink-" + i;
    const aperturePath = xml.createElementNS(root.namespaceURI, "path");
    aperture.append(aperturePath);
    find("defs").append(aperture);
    const visible = xml.createElementNS(root.namespaceURI, "g");
    visible.setAttribute("clip-path", "url(#" + aperture.id + ")");
    visible.append(eyes.children[i].cloneNode(true), iris);
    const crease = xml.createElementNS(root.namespaceURI, "path");
    crease.setAttribute("fill", "none");
    crease.setAttribute("stroke-width", "3.5");
    eye.append(visible, crease);
    const gaze = iris.querySelector(".owl-gaze")!;
    const lids = iris.querySelector(".owl-lids")!;
    eyes.append(eye);
    return { cx, eye, gaze, lids, aperturePath, crease };
  });
  eyes.replaceChildren(...halves.map(v => v.eye));

  return (chapter: number, t: number) => {
    const {clock,study,reading,offer,gaze,focus,blink,yaw,head,shoulder,
      localBill,advance,step,x:originX,y:originY} = owlPose(chapter,t);
    breast.setAttribute("display", chapter === 1 ? "none" : "inline");
    // 책을 들어 가슴에 붙일 때는 양옆의 깃이 흰 가슴깃을 감싸고 무늬를 가림
    const tuck = sin(PI*offer);
    transform(chest,move(169,138) + scale(1-.15*tuck,1-.2*tuck) + move(-169,-138));
    breast.setAttribute("opacity",String(1-ramp(offer,.23)));
    // About 원화의 머리 윤곽은 고정하고 이마와 얼굴, 부리 순으로 깊이를 더함
    const side = sin(yaw), z = cos(yaw);
    transform(headGroup,head);
    temple.setAttribute("opacity",String(Math.abs(side)*1.2));
    transform(temple,side>0 ? "translate(338 0) scale(-1 1)" : "scale(1)");
    transform(crown,move(169+8*side,0) + scale(z,1) + move(-169,0));
    transform(mask,move(169+43*side,focus) + scale(z,1) + move(-169,0));
    for (const { cx, eye, gaze: dots, lids, aperturePath, crease } of halves) {
      const ex = 169 + (cx-169)*z + 43*side;
      const size = 1 - Math.max(0,(cx-169)*side)/180;
      transform(eye, move(ex,100+focus) + scale(size) + move(-cx,-100));
      const dx = 5.1*gaze - 2.4*focus + 4.2*study + reading*(2.4+(169-cx)*.057);
      const dy = 4.6*focus + 1.8*reading + .65*cycle(clock,2.7);
      const limit = 5.8 / Math.max(5.8, Math.hypot(dx,dy));
      transform(dots, move(4 + dx*limit, -4 + dy*limit));
      const lid = 72 + 14 * focus;
      lids.setAttribute("d", `M${cx-27} 40h54V${lid}Q${cx} ${lid-6} ${cx-27} ${lid}Z`);
      // 눈꺼풀이 위아래에서 만나도 동공의 종횡비와 하이라이트는 유지함
      const gap = 30 * (1-blink);
      const upper = `M${cx-25} ${100-gap}Q${cx} ${108-gap} ${cx+25} ${100-gap}`;
      aperturePath.setAttribute("d", upper + `V${100+gap}Q${cx} ${108+gap} ${cx-25} ${100+gap}Z`);
      crease.setAttribute("d", upper);
      crease.setAttribute("opacity", String(ramp(blink, .53)));
    }
    transform(beak,localBill);
    transform(jaw,localBill);
    if (chapter === 0) {
      const beat = .5 + .5 * cycle(clock,17);
      const taps = [1-beat, beat].map(tap => tap * focus * focus);
      transform(left, move(2*taps[0],-7) + rotate(-4+7*taps[0],105,163));
      greet(t,taps[1]);
      keys.forEach((key,index) => {
        const press = ramp(taps[index]-.72,.28);
        transform(key,move(2*press,.9*press));
        key.setAttribute("fill",press>.5 ? "#ffda8c" : gold);
      });
    }
    for (const node of seated) node.setAttribute("display", chapter ? "none" : "inline");
    // 그림자와 디딘 발은 같은 바닥에 두고 들린 발만 다음 착지점으로 넘김
    const ground = (portraitTop-originY)/portraitScale;
    const foot = (side:number) => {
      const stride = ramp(advance-(side<0 ? 0 : .5),.5);
      const stance = 171+side*38;
      const x = stance+walkDistance*(advance-stride)/portraitScale;
      const y = 235+ground-Math.max(0,-step*side*9);
      return move(x,y) + scale(side,1);
    };
    feet.innerHTML = chapter ? `
      <ellipse cx="175" cy="${256+ground}" rx="105" ry="6" fill="url(#owl-hatch)" stroke="none"/>
      ${[-1,1].map(side=>`<g transform="${foot(side)}" stroke-width="4">
        <path d="M-18 3Q-25 7 -22 16H26Q31 5 17 3Q10 -9 -3 0Q-11 -6 -18 3Z" fill="${gold}"/>
        <path d="M-9 15L-8 10M7 15V10" stroke-width="3"/>
      </g>`).join("")}` : "";
    pose.innerHTML = chapter === 1 ? presentSketch(t,study,shoulder) : chapter === 2 ? openBook(t,offer) : "";
    for(const [i,star] of stars.entries()){
      const glint = hold(clock, 1.3 + i*.54, 1.61 + i*.54, .31)
        + hold(clock, 26.6 + i*.53, 26.92 + i*.53, .31);
      const offset = chapter===1 && i===0 ? move(-15+advance*32,-23)
        : chapter===0 && i===1 ? move(5,-83) : "";
      transform(star, offset + scale(.84 + .24*glint));
      star.querySelector(".rays")!.setAttribute("opacity", String(glint));
    }
    root.setAttribute("overflow", "visible");
    root.setAttribute("x", String(originX));
    root.setAttribute("y", String(originY));
    root.setAttribute("width", String(320*portraitScale));
    root.setAttribute("height", String(270*portraitScale));
    return serializer.serializeToString(root);
  };
}
