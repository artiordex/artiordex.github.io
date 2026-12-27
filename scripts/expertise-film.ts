/*
파일명: expertise-film.ts
경로: scripts/expertise-film.ts
목적: 세 편의 무음 모션 포스터를 30fps 프레임별로 출력함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/
import { filmLayout, framesPerFilm } from "../src/scripts/animations/film-layout";
import { animatePortrait } from "./expertise-owl";

type Point = [number, number];
const paper = "#fff8e8", ink = "#14213d", amber = "#fca311", white = "#fffefa";
const blue = "#94b7d8", mist = "#dbe6eb";
const {sin,cos,PI} = Math;
const mix = (from:number,to:number,t:number) => from+(to-from)*t;
const unit = (v:number) => Math.min(1, Math.max(0,v));
function ease(t:number, a:number, b:number) {
  const x=unit((t-a)/(b-a));
  return x*x*x*(10+x*(6*x-15));
}
function pop(t:number,a:number,b:number) {
  const x=unit((t-a)/(b-a))-1;
  return 1+x*x*(2.2*x+1.2);
}

function draw(c:CanvasRenderingContext2D,chapter:number,t:number) {
  c.lineCap="round";
  c.lineJoin="round";
  const group=(x:number,y:number,scale:number,angle:number,fn:()=>void)=>{
    if (scale<.001) return;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore();
  };
  const fade=(p:number,fn:()=>void)=>{
    if(p<=0) return;
    c.save();c.globalAlpha*=unit(p);fn();c.restore();
  };
  function paint(fill:string,stroke=ink,weight=5) {
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke && weight>0){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke()}
  }
  function box(x:number,y:number,w:number,h:number,r:number,fill:string,stroke=ink,weight=5) {
    c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,stroke,weight);
  }
  function disc(x:number,y:number,r:number,fill:string,stroke="",weight=5) {
    c.beginPath();c.arc(x,y,Math.max(0,r),0,2*PI);paint(fill,stroke,weight);
  }
  function path(vertices:Point[],fill="",stroke=ink,weight=5,close=false){
    c.beginPath();
    for (const [x,y] of vertices) c.lineTo(x,y);
    if(close || fill)c.closePath();
    paint(fill,stroke,weight);
  }
  function line(x:number,y:number,x2:number,y2:number,stroke=ink,w=4){
    path([[x,y],[x2,y2]],"",stroke,w);
  }
  function star(x:number,y:number,r:number,rotation:number,fill=amber){
    group(x,y,r,rotation,()=>{
      c.beginPath();c.moveTo(0,-1);
      for(let i=0;i<4;i++){c.quadraticCurveTo(.09,-.1,1,0);c.rotate(PI/2)}
      c.closePath();paint(fill,ink,.085);
    });
  }
  // 동일한 판형의 재단 표시와 점망을 모든 장면에 사용함
  function stock(){
    box(0,0,1280,720,0,paper,"");
    fade(.18,()=>{
      c.beginPath();
      for(let x=20;x<1280;x+=31) for(let y=19;y<720;y+=31) {
        c.moveTo(x+1.5,y);c.arc(x,y,1.5,0,2*PI);
      }
      paint(ink,"");
    });
    for(const x of [46,1234]) for (const y of [46,674]){
      line(x-12,y,x+12,y,ink,2);line(x,y-12,x,y+12,ink,2);
    }
  }
  stock();
  const E=(a:number,b:number)=>ease(t,a,b);
  function svg(d:string,f=paper,s=ink,w=4) {
    const p=new Path2D(d);
    c.fillStyle=f;c.fill(p);
    c.strokeStyle=s;c.lineWidth=w;c.stroke(p);
  }
  // 고정된 지면 안에서 문장이 바뀔 때만 설명 그림을 교체함
  // 문자 레이어는 재생 중에도 언어를 바꿀 수 있도록 브라우저에서 조판함
  const {center,illustration,titleOpacity,closing,next,done} = filmLayout(chapter,t);
  fade(titleOpacity,()=>group(center,298,1,0,()=>{
    line(-105,125,-105+210*(closing?E(26.48,27.45):1),125,amber,13);
    star(188,-151,26, .12+(closing?E(26.45,27.6)*PI/2:0));
  }));
  fade(illustration,()=>group(center,302,.935,0,()=>{

    const time=E(5.2,8.1);
    box(-273,-212,560,442,28,ink);
    box(-285,-226,560,442,28,white);
    const tick=(x:number,y:number,s:number,progress:number)=>group(x,y,s,0,()=>{
      disc(0,0,55,amber,ink,6);
      const first=unit(progress*3), second=unit((progress-1/3)*1.5);
      if (first>0) line(-26,0,-26+20*first,20*first,ink,12);
      if (second>0) line(-6,20,-6+32*second,20-42*second,ink,12);
    });
    if(chapter===0){
      const span=next*158;
      for(const side of [-1,1]){
        line(0,-43,side*span,-43,ink,6);
        group(side*span,-43,next*.88,0,()=>{
          box(-62,-70,124,140,10,paper);
          const scan=E(side<0?12.6:16.6,side<0?14.9:18.9);
          for(let j=0;j<4;j++){
            const y=j*26-41, end=25+10*sin(j);
            line(-36,y,end,y,ink,8);
            const trace=unit(4*scan-j);
            if(trace>0) line(-36,y,mix(-36,end,trace),y,amber,8);
          }
        });
        const flow=E(side<0?14.9:15.75,side<0?15.75:16.6);
        const distance=side<0?1-flow:flow;
        if(flow>0 && flow<1) disc(side*(65+38*distance),-43,9*sin(PI*flow),amber,ink,3);
      }
      group(0,-43,1-next*.38,0,()=>{
        for(let i=0;i<4;i++)group(0,0,1,i*PI/2,()=>{
          for(let j=-2;j<=2;j++){line(j*30,78,j*30,118);disc(j*30,118,8,(j+i+Math.floor(time*3))%3?mist:amber,ink,4)}
        });
        box(-84,-84,168,168,16,ink);
      });
      tick(193,-108,pop(t,20,21),E(20.45,21.25));
    }else if(chapter===1){
      for(let i=0;i<3;i++){
        const angle=i*2*PI/3-PI/2+.2*time;
        const radius=(1-next)*69;
        fade(1-next,()=>disc(radius*cos(angle),-45+radius*sin(angle),82,[mist,"#ffcf72cc","#94b7d8aa"][i],ink,5));
      }
      group(0,-43,next,0,()=>{
        for(const j of [-1,1])group(j*116,0,1+.12*j*done,.07*j*(1-done),()=>{
          box(-92,-109,184,218,12,j>0?"#ffdf9e":mist);
          for(let k=0;k<3;k++){
            const measure=E(18.8+k*.26,19.85+k*.26);
            const h=mix(40+19*sin(k*2+j),(j>0?47:24)*(k+1)*.72,measure);
            box(38*k-53,75-h,26,h,3,k===2?amber:ink);
          }
          const point = j<0 ? E(13,14)-E(15,16) : E(15.7,16.7);
          fade(point,()=>box(-72,90,144,6,3,amber,""));
        });
        tick(160,-77,pop(t,19.68,20.47),E(20.1,20.79));
      });
    }else{
      group(0,-44,1-.27*next,0,()=>{
        disc(0,0,126,paper,ink,8);
        for(let j=0;j<12;j++)group(0,0,1,j*PI/6,()=>line(0,-104,0,-93));
        const angle=mix(-.45*PI,.33*PI,time);
        line(0,0,-51,-36,ink,12);line(0,0,82*sin(angle),-82*cos(angle),amber,12);disc(0,0,11,ink);
      });
      for(const j of [-1,1])group(j*162,-42,next,0,()=>{
        disc(0,-34,30,j===1?amber:blue,ink);
        svg("M-47 58V39Q-41 -5 0 1Q41 -5 47 39V58Z",j===1?amber:blue,ink,6);
      });
      tick(0,-44,done*1.42,E(20,20.98));
    }
    star(-241,-179,20,.16);
  }));
}
// K-motion의 구간 출력 규격에 맞추어 세 편을 단일 소스로 관리함
const ranges = ["design","strategy","technology"].map((id,i)=>({id,startFrame:i*framesPerFilm,durationFrames:framesPerFilm}));
export function createFilm(about: string, mark: string) {
  const pose = animatePortrait(about, mark);
  return {
    title: "Shiwoo Min. — How I Work", fps: 30, durationFrames: framesPerFilm*ranges.length, ranges,
    render(frame: number, width: number, height: number) {
      const chapter = Math.floor(frame / framesPerFilm);
      const seconds = (frame % framesPerFilm) / 30;
      const fit = Math.min(width / 1280, height / 720);
      const x = (width - 1280 * fit) / 2, y = (height - 720 * fit) / 2;
      return {
        background: paper,
        draw2D(c: CanvasRenderingContext2D) {
          c.save();
          c.translate(x,y);
          c.scale(fit,fit);
          draw(c, chapter, seconds);
          c.restore();
        },
        svg: `<g transform="translate(${x} ${y}) scale(${fit})">${pose(chapter,seconds)}</g>`,
      };
    },
  };
}
