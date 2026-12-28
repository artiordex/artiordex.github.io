/*
파일명: film-type.ts
경로: src/scripts/animations/film-type.ts
목적: 영상의 좌표계에 제목과 도표 글자를 조판하고 녹음에 맞춰 부리를 움직임
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/
import { filmLayout, owlPose, portraitScale, ramp } from "./film-layout";
import copy from "../../data/expertise-translations.json";

export function createLettering(frame:HTMLElement, chapter:number) {
  const topic = [copy.design,copy.strategy,copy.technology][chapter];
  const layer = document.createElementNS("http://www.w3.org/2000/svg","svg");
  layer.setAttribute("viewBox","0 0 1280 720");
  layer.setAttribute("class","skill-print");
  layer.setAttribute("aria-hidden","true");
  const center = filmLayout(chapter,0).center;
  layer.innerHTML = `
    <g transform="translate(${center} 0)">
      <g class="film-name"><text></text><text></text></g>
      <g class="film-figure" transform="translate(0 302) scale(.935)">
        <text class="film-term" font-size="57"></text>
        <text class="film-chip" y="-15" font-size="84" fill="#fca311"></text>
        <g class="film-options" font-size="50">
          <text x="-49" y="-45">A</text><text x="-49" y="-45">B</text>
        </g>
      </g>
    </g>
    <g class="film-beak" stroke="#14213d" stroke-linejoin="round">
      <path fill="#14213d" d="M159 122L169 139 179 122Z" stroke-width="3"/>
      <path class="film-jaw" fill="#e57c00" d="M159 123Q169 147 179 123Z" stroke-width="3"/>
      <path fill="#fca311" d="M157 121Q169 106 181 121L169 134Z" stroke-width="4"/>
    </g>`;
  frame.append(layer);
  const title = layer.querySelector(".film-name")!;
  const figure = layer.querySelector(".film-figure")!;
  const term = layer.querySelector(".film-term")!;
  const chip = layer.querySelector(".film-chip")!;
  const options = layer.querySelector(".film-options")!;
  const beak = layer.querySelector(".film-beak")!;
  const jaw = layer.querySelector(".film-jaw")!;
  chip.setAttribute("display",chapter===0?"inline":"none");
  options.setAttribute("display",chapter===1?"inline":"none");
  let locale=-1;
  let size=100;
  let atEnd=false;
  function setTitle(language:number, closing:boolean) {
    locale=language;
    atEnd=closing;
    const lines = (closing ? topic.closing : topic.headline)[locale].split("|");
    const longest = Math.max(...lines.map(row=>Array.from(row.trim()).reduce((width,c)=>
      width + (/[^\u0000-\u00ff]/.test(c) ? .94 : .54),0)));
    size = Math.min(114,Math.floor(454 / longest));
    title.setAttribute("font-size",String(size));
    lines.forEach((row,i)=>{title.children[i].textContent=row.trim();});
    const period = document.createElementNS(layer.namespaceURI,"tspan");
    period.setAttribute("fill","#fca311");
    period.textContent=".";
    title.lastElementChild!.append(period);
    chip.textContent=copy.chip[locale];
  }

  // 일시정지와 탐색에서도 재생 시각을 기준으로 같은 프레임을 재구성함
  return (time:number,language:number,opening=0) => {
    const t = Math.floor(time*30+.05)/30;
    const {illustration,titleOpacity,closing,next,done}=filmLayout(chapter,t);
    if(locale!==language || atEnd!==closing) setTitle(language,closing);
    title.setAttribute("opacity",String(titleOpacity));
    figure.setAttribute("opacity",String(illustration));
    if (titleOpacity>0) {
      for(let i=0;i<2;i++) {
        const offset = closing ? 20*(1-ramp(t-26-i*.14,.81)) : 0;
        title.children[i].setAttribute("y",String(292 + (i-.18)*size + offset));
      }
    }
    if (illustration>0) {
      const index = next<.5 ? 0 : done<.5 ? 1 : 2;
      const label = topic.terms[locale][index];
      if (term.textContent!==label) term.textContent=label;
      const progress = [1-next,next-done,done][index];
      term.setAttribute("opacity",String(Math.max(0,2*progress-1)));
      term.setAttribute("y",String(163+18*(1-progress)));
      if(chapter===0) chip.setAttribute("transform",`translate(0 -43) scale(${1-.38*next}) translate(0 43)`);
      if(chapter===1) {
        options.setAttribute("transform",`translate(0 -43) scale(${next})`);
        for (const j of [-1,1]) {
          options.children[j<0?0:1].setAttribute("transform",
            `translate(${116*j} 0) rotate(${4*j*(1-done)}) scale(${1+.12*j*done})`);
        }
      }
    }
    beak.setAttribute("visibility",opening>.06?"visible":"hidden");
    if (opening>.06) {
      const {bill,x,y} = owlPose(chapter,t);
      beak.setAttribute("transform",`translate(${x} ${y}) scale(${portraitScale}) ${bill}`);
      jaw.setAttribute("transform",`translate(0 ${5.8*opening})`);
    }
  };
}
