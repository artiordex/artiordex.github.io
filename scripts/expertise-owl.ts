/*
파일명: expertise-owl.ts
경로: scripts/expertise-owl.ts
목적: About SVG의 얼굴과 날개에 장면별 시선, 발화와 손동작을 적용함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/

import { cycle, hold, ramp, owlPose, portraitScale, portraitTop, walkDistance } from "../src/scripts/animations/film-layout";

const { sin, cos, PI } = Math;
const round = (n: number) => Math.round(n * 1000) / 1000;
const rad = PI / 180;
const rotate = (angle: number, x: number, y: number) => `rotate(${round(angle)} ${x} ${y})`;
const move = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;
const scale = (x: number, y = x) => `scale(${round(x)} ${round(y)})`;
const paper = "#fff6e5", gold = "#fca311", ink = "#14213d";

// 가슴 안으로 이어지는 면에는 선을 긋지 않고, 실제로 드러나는 바깥 윤곽만 그림
function plumage(contour:string, join:string, streak:string, mantle:string) {
  return `<path d="${contour} ${join} Z" stroke="none" fill="${paper}"/>
    <path d="${mantle} Z" stroke="none" fill="url(#owl-mantle)"/>
    <path d="${contour}" stroke-width="4.5" fill="none"/>
    <path d="${streak}" fill="none" stroke="${gold}" stroke-width="3.5"/>`;
}

// 어깨는 턱 밑에 고정하고 접힌 날개가 바깥으로 펴진 뒤 끝깃이 올라가도록 함
function greetingWing(t:number, typing:number) {
  const wave=1-hold(t,2.02,29.56,1.21);
  const explain=hold(t,5.08,6.6,.92)+hold(t,21.51,23.42,1.02);
  // 끝깃의 폭과 둥근 끝을 회전축에 대해 일정하게 두어 접을 때도 깃이 뒤집히지 않게 함
  const lift=wave+.70*explain;
  const flick=wave*hold(t,.08,32.14,.78)*(7*cycle(t,7.1)+3*cycle(t,3.8));
  const swing=(122-163*lift+flick)*rad;
  const folded=(1-lift)**2;
  const x=232+(47+18*lift)*cos(swing)-9*folded;
  const y=154+(49+32*lift**3)*sin(swing)+(2+5.6*typing)*folded;
  const twist=swing+(20-48*lift)*rad;
  const point=(along:number,across:number)=>
    `${round(x+along*cos(twist)-across*sin(twist))} ${round(y+along*sin(twist)+across*cos(twist))}`;
  const ridge=`M201 129 C${256-16*lift} ${143+8*lift} ${point(-35,-20)} ${point(-8,-14)}
    Q${point(8,-11)} ${point(3,-3)}`;
  const edge=`${ridge} Q${point(9,4)} ${point(1,9)}
    Q${point(0,16)} ${point(-13,15)}
    Q${point(-20,14+13*lift)} ${218+25*lift} ${169+7*lift}`;
  // 접으면 등이 더 드러나고 들어 올리면 안쪽 깃이 관객을 향함
  const roll=1-lift;
  const mantle=`${ridge} Q${point(-4,1+roll)} ${point(-19,2+roll)}
    Q${point(-15,-1+roll)} ${point(-14,-2+roll)}
    C${point(-35,1-roll)} ${233-9*lift} ${152+9*lift} 196 129`;
  const mark=`M${point(-5,5)} Q${point(-12,7)} ${point(-23,9)}`;
  return plumage(edge,"L196 168 L190 132",mark,mantle);
}

// 축은 종이를 쥔 날개와 펜을 쥔 날개에 각각 두고 펜촉이 도표를 따라가도록 함
function presentSketch(t: number, note: number) {
  const compare = hold(t,5.33,7.75) + hold(t,15.03,17.96);
  const sweep = hold(t, 15.85, 17.28, .65);
  const choose = hold(t, 19.03, 21.31, .64);
  const tap = hold(t, 19.53, 19.89, .22);
  const x = 74 - 43*compare - 9*sweep + 5*note - 10*choose - 8*tap;
  const y = 177 - 28*compare - 9*sweep + 3*cycle(t,3) - 34*choose - 7*tap;
  const arc = hold(t,5.45,7.86,.62) + hold(t,15.15,18.07,.62);
  const angle = -23 - 55*arc - 7*sweep - 45*choose + (1-choose)*4*cycle(t,2.8);
  const show = hold(t,27.65,30.9,.94);
  const rise=9*(note+show);
  const grip=216+6*note-5*show;
  const penSide=`M141 126 C110 134 ${x+22} ${y-26} ${x-4} ${y-13}`;
  const shoulder=`M195 126 C245 136 287 ${178-rise} ${grip+10} ${206-rise}`;
  return `
    ${plumage(`${penSide}
        Q${x-17} ${y-7} ${x-10} ${y+5}
        C${x-2} ${y+24} 85 171 90 192`,
      "L109 170L141 137",`M${x+13} ${y+8} Q${x+22} ${y+10} ${x+30} ${y+6}`,
      `${penSide} Q${x+2} ${y+1} ${x+25} ${y-1} L${x+20} ${y-4} Q${x+46} ${y-4} 142 131`)}
    <g transform="${move(x,y)} ${rotate(angle,0,0)}" stroke-width="4">
      <rect x="-9" y="-43" width="18" height="80" rx="7" fill="${ink}"/>
      <path d="M-3 -38V30" stroke="${gold}" stroke-width="6"/>
      <path d="M-8 -44L-11 -56 0 -79 11 -56 8 -44Z" fill="${gold}"/>
      <path d="M0 -76V-57" stroke-width="2.5"/>
      <circle cy="-56" r="2" stroke="none" fill="${ink}"/>
      <path d="M-10 -42H10V-35H-10Z M-9 24H9V31H-9Z" fill="${paper}"/>
      <path d="M12 -11Q-11 -16 -14 -6Q-18 11 -4 13Q15 15 13 4Q18 -2 12 -11"/>
      <path d="M13 2Q6 -1 -3 0" stroke-width="3" fill="none"/>
    </g>
    <path d="${shoulder} L203 177 L187 135" fill="${paper}" stroke="none"/>
    <g transform="${move(7*note-5*show,-2+note-9*show)} ${rotate(10-13*note-11*show,211,188)}" stroke-width="4">
      <rect x="153" y="156" width="65" height="78" rx="5" fill="${gold}" transform="rotate(-14 185 195)"/>
      <rect x="166" y="148" width="65" height="81" rx="5"/>
      <path d="M177 161H209M177 171H197" stroke-width="3"/>
      <path d="M174 212V198H181V212ZM185 212V191H192V212ZM196 212V180H203V212Z" fill="${gold}" stroke-width="3"/>
    </g>
    ${plumage(`${shoulder}
      Q${grip} ${210-rise} ${grip-4} ${204-rise}
      Q${grip-13} ${198-rise} ${grip-3} ${190-rise}
      Q${grip+21} ${177-rise} 235 ${162-rise*.5}`,
      "L242 145 L197 126",`M${grip+3} ${195-rise} Q238 ${184-rise} 240 ${173-rise*.5}`,
      `${shoulder} Q${grip+33} ${190-rise} 250 ${176-rise}
       L247 ${181-rise} Q248 ${151-rise*.4} 190 128`)}`;
}

// 읽을 때는 표지를 보이고 마지막에 수평을 지나 관객 쪽으로 펼침 종이와 표지 두께를 따로 투영함
function openBook(t: number, offer: number) {
  const turn = ramp(t-8.52,1.74) + ramp(t-17.06,1.86);
  const phase = turn % 1;
  const curl = sin(PI*phase);
  const lift = hold(t,7.99,9.16,.61) + hold(t,16.54,17.81,.62);
  const catchPage = hold(t,9.4,10.31,.49) + hold(t,18.04,19.03,.54);
  const level = sin(PI*offer);
  const pitch = -1.13 + .12*cycle(t,1.55)*(1-offer) + 2.42*offer;
  const projection = sin(pitch);
  const height = 70*Math.abs(projection);
  const edge = 3 + 11*cos(pitch);
  const width = 85 + 9*offer;
  const outward = pitch > 0;
  const top = -(height+edge)/2 + 6;
  const bottom = top + height+edge;
  const cover = outward ? top : top+edge;
  const angle = -2*curl + (1-offer)*cycle(t,1.3);
  const book = move(169,202+8*level-3*offer + 1.4*cycle(t,2.4))
    + rotate(angle,0,0);
  const arch = 13 - level*5;

  // 책등과 좌우 페이지의 가장자리가 같은 곡선을 공유함
  const strip = (a:number,b:number) =>
    `M0 ${a} Q${width*.48} ${a-arch*1.47} ${width} ${a-arch}
     V${b-arch} Q${width*.48} ${b-arch*1.47} 0 ${b}Z`;
  const half = (side:number) => {
    const decoration = outward ? `
      <path d="M16 8Q39 -3 ${width-12} 0M16 20Q43 9 ${width-21} 12M16 44Q45 34 ${width-24} 35" fill="none" stroke-width="3.3"/>
      <path d="M17 32Q44 22 ${width-15} 24" fill="none" stroke="${gold}" stroke-width="6"/>`
      : `
      <path d="M9 5Q39 -8 ${width-7} -6V51Q41 49 9 63Z" stroke-width="2.4" fill="none"/>
      <path d="M14 49Q37 42 ${width-15} 43" fill="none" stroke-width="2.4"/>
      ${side < 0 ? `<use href="#mark" x="${width/2-13}" y="8" width="29" height="29" color="${ink}"/>`
        : `<path d="M17 14Q36 8 ${width-18} 8V34Q38 34 17 40Z" stroke="none" fill="url(#owl-hatch)" opacity=".54"/>`}`;
    const badge = outward && side===1 ? `
      <circle cx="40" cy="23" r="21" fill="${gold}" stroke-width="4"/>
      <path d="M30 23L38 31 51 15" fill="none"/>` : decoration;
    return `<g transform="${scale(side,1)}">
      <path d="${strip(top,bottom)}" fill="${paper}" stroke-width="4"/>
      <path d="${strip(top+edge*.47,bottom-edge*.47)}" fill="none" stroke-width="1.5"/>
      <path d="${strip(cover,cover+height)}" fill="${outward?paper:gold}" stroke-width="4"/>
      <g transform="${move(0,cover)} ${scale(1,height/70)}" opacity="${ramp(height-3,19)}">${badge}</g>
    </g>`;
  };

  // 읽는 사람의 오른쪽에서 페이지를 들어 올려 반대편 표지 뒤에 내려놓음
  const pageX = -width*cos(phase*PI);
  const pageY = top-arch-14*curl;
  const sheet = `<path d="M0 ${top} Q${pageX*.48-18*curl} ${top-arch*1.47-12*curl} ${pageX} ${pageY}
    L${pageX} ${top+22} L0 ${top+31}Z" fill="${paper}" stroke-width="3.2" opacity="${ramp(curl,.24)}"/>`;

  // 어깨에서 책 모서리까지 이어지는 한 곡선을 책 뒤와 앞에서 나눠 그림
  const grip=(side:number, raised:number, front:boolean)=>{
    const y=2-18*raised-7*level;
    const x=width+19;
    const start=`M32 -82 C73 -61 ${x} ${y-40} ${x} ${y}`;
    const outer=`C${x} ${y+17} ${width+1} ${y+26} ${width-16} ${y+19}`;
    const tip=`${outer}
        Q${width-28} ${y+13} ${width-19} ${y+6}
        Q${width-16} ${y+3} ${width-9} ${y+1}
        Q${width-1} ${y-2} ${width} ${y-10}`;
    const curve=`${start} ${tip}`;
    const coat=`${start} ${outer} Q${x-8} ${y+23} ${x-7} ${y}
      C${x-10} ${y-26} 60 -43 29 -78Z`;
    const mark=`M${width-11} ${y+11} Q${width+7} ${y+12} ${width+9} ${y-3}`;
    if(!front) return `<g transform="${scale(side,1)}">
      <path d="${curve} L44 9 L40 -47 Z" stroke="none" fill="${paper}"/>
      <path d="${coat}" stroke="none" fill="url(#owl-mantle)"/>
      <path d="${start}" fill="none" stroke-width="4.5"/>
    </g>`;
    // 손목 쪽에 가로선을 추가하지 않고 책과 겹치는 끝깃만 전경에 둠
    return `<g transform="${scale(side,1)}">
      <path d="M${x} ${y} ${tip} L${width+5} ${y-11} L${x-9} ${y-6} L${x-7} ${y+2}Z" stroke="none"/>
      <clipPath id="tip-${side}"><rect x="${width-21}" y="${y-4}" width="46" height="35"/></clipPath>
      <path d="${coat}" clip-path="url(#tip-${side})" stroke="none" fill="url(#owl-mantle)"/>
      <path d="${curve}" stroke-width="4.5" fill="none"/>
      <path d="${mark}" stroke="${gold}" stroke-width="3.5" fill="none"/>
    </g>`;
  };
  return `
    <g transform="${book}">
      ${grip(-1,lift,false)}${grip(1,catchPage,false)}
      ${sheet}
      ${half(-1)}${half(1)}
      <path d="M0 ${top}V${bottom}" stroke-width="5"/>
      <path d="M${width-29} ${top-arch-1}h12v${edge+16}l-6 -5 -6 5Z" stroke-width="2.4" fill="${outward?gold:ink}"/>
      ${grip(-1,lift,true)}${grip(1,catchPage,true)}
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
  const body = find("svg > path");
  const crown = find('.owl-head > path[fill="#fca311"]');
  const mask = find(".owl-head > path:not([fill])");
  const jaw = find(".owl-jaw");
  const beak = find(".owl-jaw + path");
  const left = find(".owl-left"), right = find(".owl-right");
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

  // About의 세 윤곽은 절대 좌표로 된 베지에 곡선임. 매 프레임 원본 좌표에서 시작함
  function outline(el: Element) {
    const d = el.getAttribute("d")!.replace("H108Z", "L108 85Z");
    if (/[^MLQCZ\s\d.]/.test(d)) throw Error("About 윤곽 좌표 형식 확인 필요");
    return (project: (x: number, y: number) => number[]) => {
      el.setAttribute("d", d.replace(/([\d.]+)\s+([\d.]+)/g,
        (_, x, y) => project(Number(x), Number(y)).map(round).join(" ")));
    };
  }
  const silhouette = outline(body), forehead = outline(crown), face = outline(mask);

  return (chapter: number, t: number) => {
    const {clock,study,reading,offer,gaze,focus,blink,yaw,tilt,project,bill,advance,step,x:originX,y:originY} = owlPose(chapter,t);
    const surface = (x: number, y: number) => project(x, y, 60 - (x - 169) ** 2 / 113);
    // 양옆 윤곽은 목에서 몸통까지 고정하고 뺨과 부리는 서로 다른 반경을 따라 회전함
    silhouette((x, y) => y > 116 ? [x,y] : project(x, y, 7));
    forehead((x, y) => project(x, y, 28 - (x - 169) ** 2 / 236));
    face(surface);
    for (const { cx, eye, gaze: dots, lids, aperturePath, crease } of halves) {
      // 눈 중심을 뺨보다 안으로 넣어 측면에서도 먼 쪽 홍채와 얼굴 테두리 사이에 여백을 둠
      const [ex, ey] = project(cx, 100, 42);
      const width = cos(yaw) - (cx - 169) / 113 * sin(yaw);
      transform(eye, move(ex, ey) + rotate(tilt/rad,0,0) + scale(width,1) + move(-cx,-100));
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
    transform(beak,bill);
    transform(jaw,bill);
    if (chapter === 0) {
      const beat = .5 + .5 * cycle(clock,17);
      const taps = [1-beat, beat].map(tap => tap * focus * focus);
      transform(left, move(6*taps[0],-7) + rotate(-4+7*taps[0],105,163));
      right.innerHTML = greetingWing(t,taps[1]);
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
      const x = 174+side*48+walkDistance*(advance-stride)/portraitScale;
      const y = 238+ground-Math.max(0,-step*side*9);
      return move(x,y) + scale(side,1);
    };
    feet.innerHTML = chapter ? `
      <ellipse cx="175" cy="${256+ground}" rx="105" ry="6" fill="url(#owl-hatch)" stroke="none"/>
      ${[-1,1].map(side=>`<g transform="${foot(side)}" stroke-width="4">
        <path d="M-18 3Q-25 7 -22 16H26Q31 5 17 3Q10 -9 -3 0Q-11 -6 -18 3Z" fill="${gold}"/>
        <path d="M-9 15L-8 10M7 15V10" stroke-width="3"/>
      </g>`).join("")}` : "";
    pose.innerHTML = chapter === 1 ? presentSketch(t,study) : chapter === 2 ? openBook(t,offer) : "";
    for(const [i,star] of stars.entries()){
      const glint = hold(clock, 1.3 + i*.54, 1.61 + i*.54, .31)
        + hold(clock, 26.6 + i*.53, 26.92 + i*.53, .31);
      const offset = chapter===1 && i===0 ? move(-15+advance*32,-23)
        : chapter===0 && i===1 ? move(5,-74) : "";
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
