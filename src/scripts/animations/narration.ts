/*
파일명: narration.ts
경로: src/scripts/animations/narration.ts
목적: 선택한 영상 한 편의 내레이션을 같은 재생 시각에서 재생하고 교체함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/
import tracks from "../../data/film-tracks.json";
import copy from "../../data/expertise-translations.json";

type Track = { times: number[], mouth: string, splits?: Record<string, number> };
const recordings: Record<string, Track> = tracks;

export function narration() {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "skill-volume";
  toggle.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="sound-on" d="M16 9q3 3 0 6M19 6q6 6 0 12"/><path class="sound-off" d="m16 10 5 5m0-5-5 5"/></svg>';
  let media: HTMLVideoElement | undefined;
  let voice: HTMLAudioElement | undefined;
  let track: Track | undefined;
  let notice: HTMLElement | undefined;
  let language = 0, muted = false, waiting = false, blocked = false;

  function syncButton() {
    const silent = muted || blocked;
    toggle.title = (!track ? copy.silent : silent ? copy.unmute : copy.mute)[language];
    toggle.setAttribute("aria-label", toggle.title);
    toggle.toggleAttribute("data-muted", silent || !track);
    toggle.disabled = !track;
    if (notice) notice.textContent = !track || blocked ? copy.silent[language] : "";
  }

  function release() {
    if (voice) {
      const prior = voice;
      voice = undefined;
      prior.pause();
      prior.removeAttribute("src");
      prior.load();
      prior.remove();
    }
    if (media) media.playbackRate = 1;
    if (notice) {
      notice.textContent = "";
      notice.classList.remove("skill-notice");
      notice = undefined;
    }
    track = media = undefined;
    blocked = waiting = false;
    toggle.remove();
  }

  function sync(force = false) {
    if (!voice || !media || !track || blocked) return;
    const player = voice;
    if (media.paused || media.ended || waiting || media.seeking) {
      player.pause();
      return;
    }
    // 짧은 오차는 영상 속도만 조절함 발화 도중 반복 탐색으로 음절이 끊기지 않도록 함
    const drift = media.currentTime - player.currentTime;
    if (Math.abs(drift) > (force ? .06 : .14) && (force || !player.seeking)) {
      media.playbackRate = 1;
      player.currentTime = media.currentTime;
    } else if (!player.seeking && player.readyState >= 2) {
      const rate = Math.abs(drift) < .033 ? 1 : 1 - Math.sign(drift) * (Math.abs(drift) > .09 ? .095 : .04);
      if (media.playbackRate !== rate) media.playbackRate = rate;
    }
    if (player.paused && !player.ended) {
      player.play().catch(error => {
        if (voice !== player || error.name === "AbortError") return;
        blocked = true;
        syncButton();
      });
    }
  }

  function connect(video: HTMLVideoElement, key: string, locale: number, status: HTMLElement) {
    release();
    language = locale;
    media = video;
    track = recordings[key];
    notice = status;
    notice.classList.add("skill-notice");
    const stage = video.closest("article")!;
    stage.append(toggle);
    if (track) {
      const player = new Audio();
      voice = player;
      player.hidden = true;
      player.preload = "none";
      player.muted = muted;
      player.addEventListener("error", () => {
        if (voice === player) {
          video.playbackRate = 1;
          track = undefined;
          syncButton();
        }
      });
      player.src = `/media/${key}.mp3`;
      stage.append(player);
      sync(true);
    }
    syncButton();
  }

  toggle.onclick = () => {
    muted = blocked ? false : !muted;
    blocked = false;
    if (voice) voice.muted = muted;
    syncButton();
    sync(true);
  };

  function watch(video: HTMLVideoElement) {
    for (const event of ["play","playing","waiting","seeking","seeked","pause","timeupdate","ended"]) {
      video.addEventListener(event, () => {
        if (media !== video) return;
        if (event === "waiting") waiting = true;
        if (event === "playing" || event === "seeked") waiting = false;
        sync(event === "playing" || event === "seeked");
      });
    }
  }

  return {
    watch, connect, release, sync,
    get times() { return track?.times; },
    split(index: number) { return track?.splits?.[index]; },
    opening(time: number) {
      return Number(track?.mouth[Math.min(track.mouth.length - 1, Math.floor(time * 30))] ?? 0) / 9;
    },
  };
}
