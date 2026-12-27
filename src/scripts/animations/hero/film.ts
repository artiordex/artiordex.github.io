/*
파일명: film.ts
경로: src/scripts/animations/hero/film.ts
목적: 자전거와 산, 독서로 이어지는 민시우의 소개 영상을 재생함
작성자: AI전략팀
작성일: 2026-12-26
수정일: 2026-12-27
*/
import { observeHero } from "./visibility";
const { cos, sin, PI } = Math;
const duration = 6000;
const tau = PI * 2,
  ink = "#0b1931",
  blue = "#1b3352",
  gold = "#ffab1a",
  paper = "#fff5dd";

export function setupFilm(hero: HTMLElement, canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const list = hero.querySelector<HTMLElement>(".scene-list")!;
  const keys = [...list.querySelectorAll("button")];
  const copy = [...hero.querySelectorAll<HTMLElement>("[data-story]")];
  const header = document.querySelector<HTMLElement>(".site-header")!;
  hero.querySelector<HTMLElement>(".reel")!.hidden = false;
  let index = 0,
    previous = 0,
    elapsed = 0,
    time = 0,
    last = 0,
    frame = 0,
    fade = 1,
    playing = false,
    visible = false;
  function path(d: string, color: string, width = 0) {
    const shape = new Path2D(d);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(shape);
    } else {
      c.fillStyle = color;
      c.fill(shape);
    }
  }
  function circle(x: number, y: number, r: number, color: string, width = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function group(x: number, y: number, a: number, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    draw();
    c.restore();
  }
  function sky(t: number, n: number) {
    const g = c.createLinearGradient(0, 0, 0, 500);
    const palette = [
      ["#ffcf7d", "#fff1cc", "#ffa75a"],
      ["#ff8733", "#ffce83", "#fff6d9"],
      ["#0a1730", "#365878", "#ec9546"],
    ][n];
    palette.forEach((col, i) => g.addColorStop(i / 2, col));
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 640);
    if (n === 2) {
      for (let i = 0; i < 94; i++)
        circle(
          320 + 311 * sin(i * 12.3),
          160 + 135 * cos(i * 77),
          1.05 + 0.85 * sin(t * 2 + i),
          paper,
        );
    } else {
      for (let i = 0; i < 10; i++) {
        const x = 760 - ((i * 107 + t * (11 + i)) % 970);
        path(`M${x} ${53 + i * 25}q36 -6 59 -4l32 -5 79 9Z`, "#fff8de9c");
      }
    }
    circle(
      397 + 13 * sin(t * 0.34),
      190 - 19 * sin(t * 0.48),
      n === 2 ? 60 : 121,
      n ? paper : gold,
    );
  }
  function ridge(
    t: number,
    y: number,
    h: number,
    seed: number,
    speed: number,
    col: string,
  ) {
    c.beginPath();
    c.moveTo(-10, 660);
    for (let x = -10; x <= 660; x += 3) {
      const u = x + t * speed + seed;
      const z =
        sin(u * 0.016) * 0.5 +
        cos(u * 0.029) * 0.24 +
        sin(u * 0.068) * 0.09 +
        cos(u * 0.16) * 0.035 +
        sin(u * 0.74) * 0.015;
      c.lineTo(x, y + z * h);
    }
    c.lineTo(660, 660);
    c.fillStyle = col;
    c.fill();
  }
  function birds(t: number) {
    for (let i = 0; i < 4; i++) {
      const flap = 7 * sin(t * 3 + i * 0.75);
      group(
        116 + i * 36 + 36 * sin(t * 0.38 + i * 0.15),
        177 - 11 * i + 19 * cos(t * 0.6 + i * 2),
        -0.2,
        () => {
          path(`M-11 ${flap} Q-4 -4 0 2 Q4 -4 11 ${flap}`, ink, 2.6);
        },
      );
    }
  }
  function rider(t: number) {
    const phase = t * tau * 1.03;
    group(318 + 9 * sin(t * 0.94), 410 - 0.95 * sin(t * 0.94), -0.105, () => {
      c.translate(-313, -420);
      for (const x of [197, 430])
        group(x, 420, t * 3.7, () => {
          for (let i = 0; i < 12; i++) {
            c.rotate(PI / 12);
            path("M-85 0H85", "#101e3790", 1.3);
          }
          circle(0, 0, 86, ink, 9);
          circle(0, 0, 81, paper, 2);
          path("M0 -86l12 1", gold, 3);
          circle(0, 0, 8, ink);
        });
      const hip = 297 + 2 * sin(phase * 2);
      // 페달 위치와 허벅지, 종아리 길이로 양쪽 무릎의 각도를 계산함
      function leg(a: number, front: boolean) {
        const px = 296 + 34 * cos(a),
          py = 426 + 34 * sin(a),
          ax = px - 18,
          ay = py - 15;
        const dx = ax - 252,
          dy = ay - hip;
        const angle =
          Math.atan2(dy, dx) - Math.acos(Math.min(1, Math.hypot(dx, dy) / 164));
        const kx = 252 + 82 * cos(angle),
          ky = hip + 82 * sin(angle);
        path(`M296 426L${px} ${py}`, ink, 6);
        path(`M${kx} ${ky}L${ax} ${ay}`, front ? "#c67642" : "#79452f", 17);
        path(
          `M${ax} ${ay}L${ax * 0.66 + kx * 0.34} ${ay * 0.66 + ky * 0.34}`,
          paper,
          18,
        );
        path(`M252 ${hip}L${kx} ${ky}`, front ? blue : ink, 31);
        path(
          `M252 ${hip}L${252 * 0.34 + kx * 0.66} ${hip * 0.34 + ky * 0.66}`,
          front ? blue : ink,
          39,
        );
        group(ax, ay, 0.13, () =>
          path("M-8 -3L8 0L32 7Q39 12 33 15H-10Z", ink),
        );
      }
      leg(phase + PI, false);
      const frame =
        "M197 420L296 426 387 338 268 348Z M296 426L254 307M430 420L377 310H408";
      path(frame, ink, 10);
      path(frame, gold, 5);
      path("M230 310H272M397 311C434 306 440 335 411 340", ink, 10);
      path("M197 412L296 407M197 428L296 445", ink, 2);
      circle(296, 426, 21, ink);
      circle(296, 426, 15, gold);
      group(0, hip - 297, 0, () => {
        path("M319 214L354 186 381 206 354 241Z", "#98532f");
        path(
          "M347 188L404 185 407 211 415 221 407 224 401 243Q376 246 350 214Z",
          "#b5683b",
        );
        path("M338 182Q350 146 390 160L414 187 382 202 369 221 346 211Z", ink);
        path("M331 189Q342 146 382 151Q413 153 423 189L388 187 362 201Z", blue);
        path("M354 172Q374 153 402 176M346 183L372 176", gold, 4);
        path("M382 203L410 200 399 210Z", ink, 5);
        path("M369 195L386 237", ink, 3);
        const jersey =
          "M220 280Q249 224 314 204L345 200 365 226 313 267 277 304Z";
        path(jersey, gold);
        path(jersey, ink, 4);
        path("M224 277L278 252 311 242 316 263 276 305Z", "#e67a15");
        path("M220 278Q202 329 273 322L285 296Z", blue);
        path("M342 235L355 283 407 309", "#c87742", 17);
        path("M341 232L350 263", ink, 32);
        path("M399 305L414 312", ink, 14);
        path("M242 251L201 256 250 244Z M233 265L159 280 234 259Z", paper);
      });
      leg(phase, true);
    });
    path("M-30 530L680 455V670H-30Z", ink);
    for (let i = 0; i < 8; i++) {
      const x = 720 - ((i * 111 + 318 * t) % 888);
      path(`M${x} ${551 - x * 0.105}l58 -6`, "#fdb54c", 4);
    }
  }
  function summit(t: number) {
    path(
      "M0 510L101 359 158 388 260 268 325 352 359 329 424 376 565 241 660 315V660H0Z",
      "#875a47",
    );
    path(
      "M155 389L260 268 238 326 248 317 212 386 184 379 117 461Z M565 241L530 326 497 323 467 351 392 414Z",
      "#ffe4ad",
    );
    ridge(t, 420, 87, 432, 8, "#485267");
    ridge(t, 475, 64, 76, 13, blue);
    path(
      "M-10 568L125 497 177 473 231 402 280 396 326 379 391 394 442 466 516 485 689 563V650H-10Z",
      ink,
    );
    path(
      "M231 402L290 393 235 444 242 424 142 518 173 475Z M327 380L392 394 442 466 377 409Z",
      "#314965",
    );
    path(
      "M280 385L286 347 298 307 329 306 340 345 348 382 335 382 313 328 300 353 295 385Z",
      ink,
    );
    path("M278 387h23 M334 384h22 M351 273L377 399", ink, 5);
    group(313, 309, 0.018 * sin(t * 2), () => {
      path("M-19 -96L20 -97 13 -81 28 -73 20 4 -22 6 -31 -61Z", gold);
      path("M-22 -75Q-13 -90 7 -81L12 -25 -3 -5 -37 -11 -41 -60Z", ink);
      path("M-33 -57L-5 -61 -3 -23 -33 -20Z", blue);
      path("M-27 -46L-12 -47", paper, 3);
      path("M20 -64L26 -31 39 -38", ink, 15);
      path("M20 -64L26 -33 39 -40", gold, 10);
      path("M-10 -94L-15 -111 7 -120 19 -112 19 -100 13 -92 8 -85Z", ink);
      path("M-17 -105Q-18 -129 7 -127Q19 -125 21 -110L34 -108 21 -104Z", blue);
      const wind = sin(t * 4) * 8;
      path(
        `M17 -92Q-6 -78 -42 ${-92 + wind}T-96 ${-84 - wind}L-73 ${-88 - wind}Q-56 ${-100 + wind} -39 ${-99 + wind}L-10 -94Z`,
        "#e85a20",
      );
    });
  }
  function book(t: number) {
    ridge(t, 360, 105, 223, 4, "#374860");
    ridge(t, 395, 65, 41, 9, blue);
    path("M0 530L135 378 320 438 500 376 650 530V660H0Z", ink);
    group(320, 461 + 4 * sin(t * 1.6), 0, () => {
      for (const side of [-1, 1])
        group(0, 0, 0, () => {
          c.scale(side, 1);
          path("M0 44Q62 -1 227 7L192 -96 0 -40Z", gold);
          path("M0 32Q65 -14 211 -1L173 -115 0 -61Z", paper);
          for (let i = 0; i < 5; i++)
            path(
              `M0 ${28 - i * 5}Q76 ${-16 - i * 6} ${208 - i * 3} ${-7 - i * 6}`,
              "#b69565",
              1.5,
            );
          path(
            "M0 1Q70 -53 196 -40L163 -157Q61 -166 0 -79Z",
            side === 1 ? paper : "#ffdd99",
          );
          for (let i = 0; i < 6; i++) {
            path(
              `M24 ${-73 + i * 10}Q79 ${-122 + i * 11} ${146 + i * 3} ${-125 + i * 11}`,
              "#b79059",
              2,
            );
          }
        });
      const a = ((t * 0.5) % 1) * PI,
        x = 175 * cos(a),
        y = 139 * sin(a);
      path(
        `M0 0Q${x * 0.44} ${-55 - y} ${x} ${-40 - y}L${x * 0.83} ${-156 - y * 0.75}Q${x * 0.4} ${-160 - y} 0 -80Z`,
        a < PI / 2 ? "#fce7bc" : "#fff8e8",
      );
      path("M0 0V-80", "#a77840", 2);
    });
    const x = 270 + 90 * sin(t * 0.7),
      y = 180 + 46 * cos(t * 0.7);
    path(`M160 350Q45 180 ${x} ${y}`, "#ffffff99", 2);
    group(x, y, -0.18 + 0.28 * sin(t * 0.7), () => {
      path("M-65 -32L70 -20 -34 2Z", paper);
      path("M-34 2L70 -20 -18 41Z", "#e28312");
      path("M-22 14L70 -20 12 41Z", gold);
    });
  }
  function scene(n: number) {
    sky(time, n);
    if (n === 0) {
      ridge(time, 294, 82, 167, 13, "#efa54c");
      ridge(time, 352, 82, 391, 33, "#c97436");
      ridge(time, 414, 78, 59, 73, "#586078");
      ridge(time, 467, 59, 12, 145, blue);
      rider(time);
    } else if (n === 1) summit(time);
    else book(time);
    if (n !== 2) birds(time);
  }
  function draw() {
    c.setTransform(canvas.width / 640, 0, 0, canvas.height / 640, 0, 0);
    c.clearRect(0, 0, 640, 640);
    c.lineCap = c.lineJoin = "round";
    c.save();
    c.beginPath();
    c.arc(320, 320, 297, 0, tau);
    c.clip();
    if (fade < 1) {
      scene(previous);
      c.beginPath();
      c.arc(397, 190, 480 * (1 - (1 - fade) ** 3), 0, tau);
      c.clip();
    }
    scene(index);
    c.restore();
    const dark = document.documentElement.dataset.theme === "dark";
    circle(320, 320, 313, dark ? "#ffffff55" : "#14213d44", 1);
    const angle = time * 0.34 - 0.86;
    circle(320 + 313 * cos(angle), 320 + 313 * sin(angle), 6, gold);
    list.style.setProperty(
      "--playhead",
      playing ? String(elapsed / duration) : "1",
    );
  }
  function choose(i: number) {
    elapsed = 0;
    if (index !== i) {
      previous = index;
      index = i;
      fade = playing ? 0 : 1;
      keys.forEach((key, n) => {
        key.setAttribute("aria-pressed", String(i === n));
        copy[n].hidden = n !== i;
        copy[n].classList.toggle("arriving", n === i);
      });
    }
    draw();
  }
  function next(step: number) {
    choose((index + step + keys.length) % keys.length);
  }
  keys.forEach((key, i) => key.addEventListener("click", () => choose(i)));
  hero.querySelector(".next")!.addEventListener("click", () => next(1));
  hero.querySelector(".prev")!.addEventListener("click", () => next(-1));
  list.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    next(event.key === "ArrowRight" ? 1 : -1);
    keys[index].focus();
  });
  let touch = 0;
  canvas.addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches[0].clientX;
    },
    { passive: true },
  );
  canvas.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touch;
    if (Math.abs(dx) > 45) next(dx < 0 ? 1 : -1);
  });
  function tick(now: number) {
    const dt = last ? Math.min(80, now - last) : 0;
    last = now;
    time += dt / 1000;
    elapsed += dt;
    fade = Math.min(1, fade + dt / 880);
    if (elapsed >= duration) next(1);
    else draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (playing && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  observeHero(hero, active => {
    visible = active;
    sync();
  });
  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener(
    "scroll",
    () => {
      if (playing)
        header.style.setProperty(
          "--scroll",
          String(
            scrollY /
              Math.max(1, document.documentElement.scrollHeight - innerHeight),
          ),
        );
    },
    { passive: true },
  );
  return (enabled: boolean) => {
    playing = enabled;
    if (!playing) fade = 1;
    draw();
    sync();
  };
}
