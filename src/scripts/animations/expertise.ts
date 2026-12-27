/*
파일명: expertise.ts
경로: src/scripts/animations/expertise.ts
목적: 선택한 한 편을 확대하고 현재 시각과 언어에 맞는 자막을 영상에 표시함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-28
*/
import "./expertise.scss";
import { changeLayout } from "./film-transition";
import { createLettering } from "./film-type";
import { narration } from "./narration";
import { languages } from "../language";
import { observeHero as observeVisibility } from "./hero/visibility";
import copy from "../../data/expertise-translations.json";

const topics = [
  { file: "design", ...copy.design,
    icon: '<path d="m13 6 3-3 5 5-3 3-5-5ZM13 6 6 8 3 21l13-3 2-7M3 21l6-6"/><circle cx="10.5" cy="13.5" r="2"/>' },
  { file: "strategy", ...copy.strategy,
    icon: '<circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-3 6-6 3 3-6 6-3Zm-6 3 3 3"/>' },
  { file: "technology", ...copy.technology,
    icon: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M6.5 6.5h.1m5.4 0h5M6.5 17.5h.1m5.4 0h5"/>' },
];
const { play, pause, unavailable, collapse } = copy;
const cueTimes = [[0,6,13,18,26,33], [0,6,11,17,24,33], [0,6,13,20,28,33]];

export function present(area: HTMLElement) {
  area.className = "skill-show";
  const audio = narration();
  const players = [...area.querySelectorAll("article")].map((article, i) => {
    const { file, icon } = topics[i];
    article.className = "skill-stage";
    const heading = article.querySelector("h3")!;
    const headingText = document.createElement("span");
    heading.replaceChildren(headingText);
    heading.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true" viewBox="0 0 24 24">${icon}</svg>`);
    const frame = document.createElement("div");
    frame.className = "skill-frame";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "skill-play";
    button.innerHTML = `<video aria-hidden="true" poster="/media/${file}.webp" preload="none" muted playsinline disablepictureinpicture></video>
      <span class="skill-symbol" aria-hidden="true"></span>`;
    const video = button.querySelector("video")!;
    const line = document.createElement("span");
    line.className = "skill-subtitle";
    line.setAttribute("aria-hidden","true");
    frame.append(button);
    const draw = createLettering(frame,i);
    frame.append(line);
    audio.watch(video);
    video.muted = true;
    const caption = document.createElement("div");
    caption.className = "skill-caption";
    caption.innerHTML = '<h4></h4><p></p>';
    const status = document.createElement("span");
    status.setAttribute("role","status");
    const transcript = document.createElement("p");
    transcript.className = "sr-only";
    article.replaceChildren(heading, frame, transcript, caption, status);
    return { article, heading, headingText, draw, frame, video, button, line, transcript, caption, status };
  });

  const close = document.createElement("button");
  close.type = "button";
  close.className = "skill-close";
  close.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';

  let language = 0;
  let current = -1;
  function sync(i: number) {
    const { video, button } = players[i];
    const command = video.paused ? play : pause;
    button.toggleAttribute("data-playing", !video.paused);
    button.setAttribute("aria-expanded", String(current === i));
    const headline=topics[i].headline[language].replace("|","");
    button.setAttribute("aria-label", `${headline} · ${topics[i].title[language]} · ${command[language]}`);
  }

  function subtitle(i: number) {
    if (current !== i) return;
    const { video, line, button } = players[i];
    const times = audio.times ?? cueTimes[i];
    const time = video.currentTime;
    const index = Math.min(times.length - 2, times.filter(start => time >= start).length - 1);
    const cue = topics[i].cues[language][index];
    // 좁은 화면에서는 번역문마다 지정한 호흡 지점에서 두 번에 나누어 읽음
    const split = audio.split(index) ?? (times[index] + times[index+1]) / 2;
    const part = time < split ? 0 : 1;
    const text = button.clientWidth < 480 && cue.includes("|") ? cue.split("|")[part].trim() : cue.replace("|", "");
    if (line.textContent !== text) line.textContent = text;
  }

  function voice(i:number) {
    audio.connect(players[i].video,topics[i].file+"-"+languages[language],language,players[i].status);
  }
  function print(i:number,time=players[i].video.currentTime) {
    const active = i===current && players[i].video.readyState>=2;
    players[i].draw(active ? time : 0, language, active ? audio.opening(time) : 0);
  }
  function localize() {
    area.lang = document.documentElement.dataset.language || "ko";
    language = Math.max(0, languages.indexOf(area.lang));
    close.title = collapse[language];
    close.setAttribute("aria-label", collapse[language]);
    if(current!==-1) voice(current);
    players.forEach(({ headingText, caption, status, transcript }, i) => {
      headingText.textContent=topics[i].headline[language].replace("|","");
      print(i);
      const { title, description, cues } = topics[i];
      sync(i);
      caption.querySelector("h4")!.textContent = title[language];
      caption.querySelector("p")!.textContent = description[language];
      transcript.textContent = cues[language].join(" ").replaceAll("|", "");
      subtitle(i);
      if (i!==current && status.textContent) status.textContent = unavailable[language];
    });
  }
  localize();
  document.addEventListener("portfolio-language", localize);
  window.addEventListener("resize", () => { if (current !== -1) subtitle(current); });

  function select(next: number, reveal = true) {
    if (current === next) return;
    const previous = current;
    changeLayout(area, players, previous, next, reveal, () => {
      current=next;
      if (previous !== -1) {
        const {video,line,button}=players[previous];
        const returnFocus=document.activeElement===close || document.activeElement?.classList.contains("skill-volume");
        audio.release();
        video.pause();
        video.replaceChildren();
        video.load();
        line.textContent="";
        if(returnFocus)button.focus({preventScroll:true});
        close.remove();
        print(previous);
      }
      area.toggleAttribute("data-expanded", current!==-1);
      players.forEach(({article},i)=>{
        article.classList.toggle("is-current",i===current);
        sync(i);
      });
      if (current!==-1) {
        players[current].article.append(close);
        voice(current);
      }
    });
  }

  close.addEventListener("click", () => select(-1));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && current !== -1 && !event.defaultPrevented) select(-1);
  });

  players.forEach(({ video, button, status }, i) => {
    function showError() {
      if (current !== i) return;
      select(-1);
      status.textContent = unavailable[language];
    }

    button.addEventListener("click", () => {
      if (!video.paused) {
        video.pause();
        return;
      }
      for (const player of players) player.status.textContent = "";
      select(i);
      if (!video.childElementCount) {
        // 표지만 보고 지나갈 때는 영상 파일을 요청하지 않음
        const url = `/media/${topics[i].file}`;
        video.innerHTML = `<source src="${url}.webm" type='video/webm; codecs="vp9"'>
          <source src="${url}.mp4" type="video/mp4">`;
        const fallback = video.lastElementChild!;
        fallback.addEventListener("error", () => {
          if (fallback.parentNode === video) showError();
        });
      }
      subtitle(i);
      const playing=video.play();
      audio.sync(true);
      playing.catch(error => {
        if (error.name !== "AbortError") showError();
      });
    });
    let callback=0;
    function scheduleFrame() {
      if (callback || video.paused || i!==current) return;
      const next=(time:number)=>{
        callback=0;
        if(i===current)print(i,time);
        scheduleFrame();
      };
      callback=typeof video.requestVideoFrameCallback==="function"
        ? video.requestVideoFrameCallback((_,frame)=>next(frame.mediaTime))
        : requestAnimationFrame(()=>next(video.currentTime));
    }
    video.addEventListener("playing",scheduleFrame);
    video.addEventListener("pause",()=>{
      if(!callback)return;
      if(typeof video.cancelVideoFrameCallback==="function")video.cancelVideoFrameCallback(callback);
      else cancelAnimationFrame(callback);
      callback=0;
    });
    video.addEventListener("loadeddata",()=>print(i));
    video.addEventListener("timeupdate", () => subtitle(i));
    video.addEventListener("seeked", () => { subtitle(i); print(i); });
    video.addEventListener("play", () => sync(i));
    video.addEventListener("pause", () => sync(i));
    video.addEventListener("ended", () => { if (current === i) select(-1); });
    video.addEventListener("error", showError);
    observeVisibility(video, visible => {
      if (!visible && current === i) video.pause();
    });
  });
  observeVisibility(area, visible => {
    if (!visible && current !== -1) select(-1, false);
  });
}
