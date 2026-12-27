/*
파일명: film-transition.ts
경로: src/scripts/animations/film-transition.ts
목적: 포스터와 영상의 위치 및 마지막 프레임을 보존하면서 세 편의 배치를 전환함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/

type Card = {
  frame: HTMLElement;
  heading: HTMLElement;
  caption: HTMLElement;
  video: HTMLVideoElement;
};

const easing = "cubic-bezier(.4,0,.21,1)";
const samples=72;
const transitions = new WeakMap<HTMLElement,AbortController>();

function measure(card:Card) {
  return {
    frame:card.frame.getBoundingClientRect(),
    heading:card.heading.getBoundingClientRect(),
    font:parseFloat(getComputedStyle(card.heading).fontSize),
    caption:card.caption.getBoundingClientRect()
  };
}

type Box = ReturnType<typeof measure>;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const glide=(t:number,start=0,end=1)=>{
  const p=Math.max(0,Math.min(1,(t-start)/(end-start)));
  return p*p*(3-2*p);
};

// 실제 세 포스터의 위치와 크기로 동선을 정함 반환 시 같은 경로를 역순으로 사용함
// 오른쪽 두 칸이 만들어지는 동안 선택한 카드는 비어 있는 아랫줄을 거쳐 왼쪽으로 이동함
function cardPath(row:Box[], expanded:Box[], focus:number, index:number, stacked:boolean, returning:boolean) {
  const a=row[index], b=expanded[index], end=returning?a:b;
  const selected=index===focus;
  const lower=index===(focus===2?1:2);
  const distance=expanded[focus===2?1:2].frame.top-expanded[focus].frame.top;
  const frames:Keyframe[]=[], headings:Keyframe[]=[];
  let bottom=0;
  for(let step=0;step<=samples;step++) {
    const t=returning?1-step/samples:step/samples;
    const progress=glide(t);
    let across=progress, down=progress, resize=progress, arc=0, tuck=0, shift=0;
    if (stacked) {
      // 세로 목록에서는 위에 있는 카드와 선택한 카드가 서로 다른 열을 따라 지나감
      if (focus===0) {
        across=glide(t,.04,.66);
        down=selected ? progress : glide(t,.10,1);
        resize=across;
      } else if (selected) {
        const right=expanded[focus===2?1:2];
        const fold=glide(t,0,.27)*(1-glide(t,focus===2 ? .745 : .6,1));
        shift=(right.frame.left-b.frame.left)*fold;
        tuck=(1-right.frame.width/b.frame.width)*fold;
        down=glide(t,.14,.66);
      } else {
        const trailing=focus===2 && index===0;
        across=focus===2 ? glide(t,.53,.75) : glide(t,0,.30);
        down=trailing ? glide(t,.237,.91) : glide(t,.14,.65);
        resize=glide(t,0,.27);
      }
    } else if (focus===0) {
      // 첫 편은 왼쪽에 고정하고 아래 칸이 열리는 대로 가운데 카드를 오른쪽으로 보냄
      across=lower ? progress : glide(t,.255,1);
      down=lower ? glide(t,0,.49) : across;
      resize=across;
      tuck=selected ? 0 : .075*Math.sin(Math.PI*t);
    } else if (selected) {
      across=glide(t,.167,.674);
      resize=.04*progress+.96*glide(t,.455,1);
      arc=distance*glide(t,0,.28)*(1-glide(t,.52,1));
    } else {
      across=lower ? glide(t,.159,.548) : glide(t,.139,.985);
      down=lower ? (focus===2?glide(t,.452,.714):glide(t,0,.55)) : progress;
      tuck=.18*glide(t,0,.30)*(1-glide(t,.67,1));
    }
    const width=mix(a.frame.width,b.frame.width,resize)*(1-tuck);
    const x=mix(a.frame.left,b.frame.left,across)+shift;
    const y=mix(a.frame.top,b.frame.top,down)+arc;
    const gap=mix(a.frame.top-a.heading.top,b.frame.top-b.heading.top,resize)*(1-tuck);
    const font=mix(a.font,b.font,resize)*(1-tuck);
    bottom=Math.max(bottom,y+width*9/16);
    frames.push({transform:transform(x-end.frame.left,y-end.frame.top,width/end.frame.width)});
    headings.push({transform:transform(x-end.heading.left,y-gap-end.heading.top,font/end.font)});
  }
  return {frames,headings,bottom};
}

// 좁은 창에서는 카드가 지나갈 자리만 확보함 사용자가 직접 이동하면 즉시 양보함
function fitViewport(delta:number,ms:number,signal:AbortSignal) {
  if (Math.abs(delta)<2) return;
  const start=window.scrollY, time=performance.now();
  let expected=start;
  function move(now:number) {
    if(signal.aborted || Math.abs(expected-window.scrollY)>1) return;
    const t=(now-time)/ms;
    expected=start+delta*glide(t);
    window.scrollTo({top:expected,behavior:"instant"});
    if(t<1) requestAnimationFrame(move);
  }
  requestAnimationFrame(move);
}

function transform(x:number,y:number,scale:number) {
  return `translate3d(${x}px,${y}px,0) scale(${scale})`;
}

// 미디어를 해제하기 전에 현재 프레임과 해당 언어의 인쇄 레이어를 함께 보존함
function freeze({frame,video}:Card) {
  const pending=frame.querySelector<HTMLElement>(".skill-still");
  if (pending && parseFloat(getComputedStyle(pending).opacity)>.5 && !pending.style.maskImage) {
    const copy=pending.cloneNode(true) as HTMLElement;
    const canvas=pending.querySelector("canvas");
    if (canvas) copy.querySelector("canvas")!.getContext("2d")?.drawImage(canvas,0,0);
    return copy;
  }
  const still = document.createElement("div");
  still.className = "skill-still";
  still.setAttribute("aria-hidden","true");
  still.inert=true;
  if (video.readyState>=2 && video.videoWidth) {
    const canvas=document.createElement("canvas");
    canvas.width=video.videoWidth;
    canvas.height=video.videoHeight;
    canvas.getContext("2d")?.drawImage(video,0,0);
    still.append(canvas);
  } else {
    const poster = new Image();
    poster.src=video.poster;
    poster.alt="";
    still.append(poster);
  }
  const graphic=frame.querySelector(".skill-print")!.cloneNode(true) as SVGElement;
  graphic.querySelectorAll("[class]").forEach(el=>el.removeAttribute("class"));
  still.append(graphic);
  const subtitle=frame.querySelector(".skill-subtitle");
  if (subtitle?.textContent) {
    const text=subtitle.cloneNode(true) as HTMLElement;
    text.className="skill-frozen-line";
    still.append(text);
  } else {
    const symbol=frame.querySelector(".skill-symbol")!;
    const icon=symbol.getBoundingClientRect(), rect=frame.getBoundingClientRect();
    if (icon.width && rect.width) {
      const play = document.createElement("span");
      play.className="skill-symbol";
      Object.assign(play.style,{
        left:100*(icon.left-rect.left)/rect.width+"%", top:100*(icon.top-rect.top)/rect.height+"%",
        width:100*icon.width/rect.width+"%",right:"auto",bottom:"auto"
      });
      still.append(play);
    }
  }
  return still;
}

export function changeLayout(area:HTMLElement,cards:Card[],previous:number,next:number,reveal:boolean,commit:()=>void) {
  const animate = reveal && matchMedia("(prefers-reduced-motion: no-preference)").matches
    && typeof area.animate==="function";
  const swap=previous>=0 && next>=0;
  const focus=next<0?previous:next;
  const initial=area.getBoundingClientRect();
  const before=cards.map(measure);
  const title=area.previousElementSibling;
  const titleTop=title?.getBoundingClientRect().top;
  // 편을 바꿀 때는 큰 화면과 두 작은 화면을 고정한 채 같은 자리의 내용만 교체함
  const order=(index:number)=>[index,...cards.map((_,i)=>i).filter(i=>i!==index)];
  const fromSlots=order(previous), toSlots=order(next);
  const sources=cards.map((_,i)=>swap ? fromSlots[toSlots.indexOf(i)] : i);
  const stills=sources.map((source,i)=>animate && (swap ? source!==i : i===focus) ? freeze(cards[source]) : null);
  const controls=animate && next<0 ? Array.from(area.querySelectorAll(".skill-volume,.skill-close"),button=>{
    const copy=document.createElement("span");
    copy.className="skill-control-still";
    copy.setAttribute("aria-hidden","true");
    copy.append(button.querySelector("svg")!.cloneNode(true));
    copy.querySelector(button.hasAttribute("data-muted")?".sound-on":".sound-off")?.remove();
    return {copy,rect:button.getBoundingClientRect()};
  }) : [];
  const interrupted=cards.some(({frame})=>frame.getAnimations().some(animation=>animation.id==="film-layout"));
  transitions.get(area)?.abort();
  area.getAnimations({subtree:true}).forEach(motion=>{
    if (motion.id==="film-layout") motion.cancel();
  });
  title?.getAnimations().forEach(motion=>{ if(motion.id==="film-layout") motion.cancel(); });
  area.querySelectorAll(".skill-still,.skill-departing,.skill-control-still").forEach(el=>el.remove());
  commit();
  if (!reveal) {
    // 다른 섹션으로 이동한 경우 그 지점을 유지하고 재생 자원을 즉시 반환함
    if (initial.bottom<=0) {
      const delta = area.getBoundingClientRect().bottom - initial.bottom;
      if (Math.abs(delta)>1) window.scrollBy({top:delta,behavior:"instant"});
    }
    return;
  }

  const header=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const target=cards[focus].frame.parentElement!;
  const bounds=target.getBoundingClientRect();
  if (!animate) {
    if (bounds.top<header || bounds.bottom>innerHeight) target.scrollIntoView({behavior:"instant",block:"start"});
    return;
  }
  const controller=new AbortController();
  const {signal}=controller;
  transitions.set(area,controller);
  const duration=swap?540:next<0?1370:1280;
  const play=(node:Element,poses:Keyframe[],options:KeyframeAnimationOptions={})=>
    node.animate(poses,{id:"film-layout",duration,easing,...options});

  // 휴대폰에서 위의 두 카드가 사라지거나 복원되는 높이만큼 좌표계를 보정함
  // 보정 전후의 선택한 영상과 아래 섹션은 같은 화면 좌표에서 애니메이션을 시작함
  const stacked=!swap && (next<0
    ? cards[1].frame.parentElement!.offsetTop>cards[0].frame.parentElement!.offsetTop
    : before[1].heading.top>before[0].heading.bottom);
  if (stacked && focus>0) {
    const first=before[focus].heading.top;
    const maxTop=Math.max(header+12,Math.min(header+82,innerHeight-bounds.height-175));
    const anchor=next<0 ? first : Math.max(header+12,Math.min(first,maxTop));
    window.scrollBy({top:Math.round(bounds.top-anchor),behavior:"instant"});
  }

  const final=area.getBoundingClientRect();
  const after=cards.map(measure);
  const startHeight=Math.max(0,initial.bottom-final.top);
  if (Math.abs(startHeight-final.height)>1) {
    const profile=Array.from({length:samples+1},(_,step)=>{
      const t=step/samples;
      const progress=stacked && !focus
        ? (next<0 ? 1-glide(1-t,.10,1) : glide(t,.10,1)) : glide(t);
      return {height:mix(startHeight,final.height,progress)+"px"};
    });
    play(area,profile,{easing:"linear"});
  }
  if (title && titleTop!==undefined && Math.abs(initial.top-final.top)>1) {
    const offset=titleTop-title.getBoundingClientRect().top;
    if (next<0) {
      play(title,[{opacity:1,transform:"translateY("+offset+"px)"},
        {opacity:0,transform:"translateY("+(offset-10)+"px)"}],{duration:245});
    } else {
      play(title,[{opacity:0,transform:"translateY(-12px)"},{opacity:1,transform:"none"}],
        {delay:duration*.70,duration:duration*.30,fill:"backwards"});
    }
  }
  for (const {copy,rect} of controls) {
    copy.style.left=rect.left-final.left+"px";
    copy.style.top=rect.top-final.top+"px";
    area.append(copy);
    play(copy,[{opacity:1},{opacity:0,transform:"translateY(-5px)"}],{duration:210,fill:"forwards"})
      .onfinish=()=>copy.remove();
  }
  if (!swap && next>=0) {
    for(const control of area.querySelectorAll(".skill-close,.skill-volume")) {
      play(control,[{opacity:0,transform:"translateY(6px)"},{opacity:1,transform:"none"}],
        {delay:duration*.72,duration:duration*.28,fill:"backwards"});
    }
  }
  let bottom=after[focus].frame.bottom;
  cards.forEach(({frame,heading,caption,video},i)=>{
    const first=before[sources[i]], last=after[i];
    if (!last.frame.width) return;
    if (previous<0 && first.caption.top<innerHeight && first.caption.bottom>header) {
      const ghost=caption.cloneNode(true) as HTMLElement;
      ghost.className="skill-departing";
      ghost.inert=true;
      ghost.setAttribute("aria-hidden","true");
      Object.assign(ghost.style,{
        left:first.caption.left-final.left+"px", top:first.caption.top-final.top+"px",
        width:first.caption.width+"px", height:first.caption.height+"px"
      });
      area.prepend(ghost);
      play(ghost,[{opacity:1},{opacity:0,transform:"translateY(8px)"}],{duration:duration*.22,fill:"forwards"})
        .onfinish=()=>ghost.remove();
    }
    if (swap || interrupted) {
      for (const [node,a,b] of [[frame,first.frame,last.frame],[heading,first.heading,last.heading]] as const) {
        const scale=node===frame?a.width/b.width:first.font/last.font;
        const from=transform(a.left-b.left,a.top-b.top,scale);
        if (swap && node===heading && sources[i]!==i) {
          play(heading,[{opacity:0,transform:from},{opacity:1,transform:"none"}]);
        } else {
          play(node,[{transform:from},{transform:"none"}]);
        }
      }
    } else {
      const returning=next<0;
      const path=cardPath(returning?after:before,returning?before:after,focus,i,stacked,returning);
      if (i===focus && !stacked) bottom=Math.max(bottom,path.bottom);
      play(frame,path.frames,{easing:"linear"});
      play(heading,path.headings,{easing:"linear"});
    }
    if (next<0 && i===focus) {
      play(frame.parentElement!,[{zIndex:2},{zIndex:2}]);
    }
    const still=stills[i];
    if (still) {
      frame.append(still);
      const dissolve=()=>{
        video.removeEventListener("loadeddata",dissolve);
        video.removeEventListener("playing",dissolve);
        if (signal.aborted || !still.isConnected) return;
        // 서로 다른 두 장면의 활자와 얼굴이 겹치지 않게 부드러운 경계로 다음 편을 드러냄
        const wipe=swap && CSS.supports("mask-image","linear-gradient(90deg,transparent,black)");
        if (wipe) {
          still.style.maskImage="linear-gradient(90deg,transparent 44%,black 56%)";
          still.style.maskSize="230% 100%";
        } else if (next<0) {
          play(still.querySelector(".skill-print")!,[{opacity:1},{opacity:0}],
            {delay:duration*.43,duration:duration*.19,fill:"both"});
        }
        const fade=play(still,wipe
          ? [{maskPosition:"100% 0%"},{maskPosition:"0% 0%"}]
          : [{opacity:1},{opacity:0}],{
          duration:swap?540:duration*.34, delay:swap?0:next<0?duration*.59:duration*.50,fill:"both",easing:"ease-in-out"
        });
        fade.onfinish=()=>still.remove();
      };
      if (i===next && video.readyState<2) {
        video.addEventListener("loadeddata",dissolve,{signal});
        video.addEventListener("playing",dissolve,{signal});
      } else dissolve();
    }
    if (next<0) play(caption,[{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],
      {delay:duration*.77,fill:"backwards",duration:duration*.23});
  });

  // 페이지를 맨 위로 당기지 않고 영상이 잘린 만큼만 부드럽게 이동함
  if (!swap && next>=0) {
    const top=after[focus].heading.top;
    const room=top-header-12;
    const shift=Math.min(room,bottom>innerHeight ? bottom-innerHeight+18 : 0);
    fitViewport(shift,duration*.48,signal);
  }
}
