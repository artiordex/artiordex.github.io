/*
파일명: journey.ts
경로: src/scripts/animations/hero/journey.ts
목적: 지도에서 렌즈와 지구를 거쳐 계곡으로 진입하는 카메라를 그림
작성자: AI전략팀
작성일: 2026-12-26
수정일: 2026-12-28
*/
import { drawValley } from "./valley";

const { sin, cos, PI, pow } = Math;
const tau = PI * 2,
  gold = "#ffb531",
  cream = "#fff0c8",
  navy = "#0a172d";
export function ease(a: number, b: number, t: number) {
  return 0.5 - 0.5 * cos(PI * Math.max(0, Math.min(1, (t - a) / (b - a))));
}

// 지도 등고선은 매 프레임 재계산하지 않음
function contours() {
  const path = new Path2D();
  for (let k = 1; k < 60; k++) {
    for (let j = 0; j <= 180; j++) {
      const a = (j * tau) / 180;
      const r =
        k *
        16 *
        (1 +
          0.2 * cos(a * 3 + k * 0.037) +
          0.09 * sin(5 * a) +
          0.06 * cos(7 * a - k * 0.12) +
          0.02 * sin(18 * a));
      const x = r * cos(a),
        y = r * sin(a) * 0.76;
      if (j === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
  }
  const tile = document.createElement("canvas");
  tile.width = tile.height = 1800;
  const pen = tile.getContext("2d")!;
  pen.translate(900, 900);
  pen.strokeStyle = "#6ca3b93a";
  pen.stroke(path);
  const fade = pen.createRadialGradient(0, 0, 625, 0, 0, 900);
  fade.addColorStop(0, "black");
  fade.addColorStop(1, "transparent");
  pen.globalCompositeOperation = "destination-in";
  pen.fillStyle = fade;
  pen.fillRect(-900, -900, 1800, 1800);
  return tile;
}

export function createJourney(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const chart = contours();
  const route = (p: number) => [p * 980 - 490, 75 * sin(8 * p) + 38 * sin(13 * p) - 110 * p + 120];
  const starsBySize = Array.from({ length: 4 }, (_, j) =>
    Array.from({ length: 85 }, (_, k) => {
      const i = 4 * k + j;
      return [cos(i * 2.39996), sin(i * 2.39996), 23 + ((i * 213.47) % 1050)];
    }),
  );
  function disk(r: number, color: string | CanvasGradient, width = 0, x = 0, y = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function path(d: string, color: string, width = 0) {
    const p = new Path2D(d);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(p);
    } else {
      c.fillStyle = color;
      c.fill(p);
    }
  }
  function halo(radius: number, color: string) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    disk(radius, g);
  }
  function ticks(radius: number, count: number, length: number, color: string) {
    c.save();
    c.strokeStyle = color;
    c.beginPath();
    for (let i = 0; i < count; i++) {
      c.moveTo(0, -radius);
      c.lineTo(0, -radius + length * (i % 5 === 0 ? 1 : 0.4));
      c.rotate(tau / count);
    }
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
  }
  function spark(r: number) {
    c.save();
    c.scale(r / 10, r / 10);
    path("M0 -14Q1 -1 10 0Q1 1 0 14Q-1 1 -10 0Q-1 -1 0 -14", cream);
    c.restore();
  }
  function map(t: number) {
    const p = 0.28 + 0.57 * ease(-0.65, 3.3, t);
    const [x, y] = route(p);
    c.save();
    c.rotate(-0.31 + 0.09 * t);
    c.translate(-x, -y);

    c.drawImage(chart, -806, -1020);
    for (let j = -12; j <= 12; j++) {
      c.fillStyle = "#94bdd61a";
      c.fillRect(-1400, j * 100, 2800, 1);
      c.fillRect(j * 100, -1400, 1, 2800);
    }
    c.save();
    c.translate(340, 26);
    disk(218, "#f3bd6159", 1);
    ticks(218, 120, 16, "#f3bd6199");
    disk(170, "#f3bd6159", 1);
    c.restore();
    c.beginPath();
    for (let i = 0; i <= 240; i++) {
      const [px, py] = route((i * p) / 240);
      c.lineTo(px, py);
    }
    c.strokeStyle = "#ff9f001c";
    c.lineWidth = 20;
    c.stroke();
    c.lineWidth = 11;
    c.stroke();
    c.strokeStyle = gold;
    c.lineWidth = 5;
    c.stroke();
    for (const n of [0.06, 0.27, 0.48, 0.7]) {
      if (n > p) continue;
      const [mx, my] = route(n);
      disk(10, navy, 0, mx, my);
      disk(10, gold, 2, mx, my);
      disk(4, cream, 0, mx, my);
    }
    c.restore();
    c.save();
    halo(120, "#ffa42d66");
    spark(26);
    c.rotate(0.85 - 0.045 * t + 0.13 * sin(t * 4));
    c.translate(0, -600 * ease(2.15, 3, t));
    path("M0 0L-28 -85V-373Q0 -390 28 -373V-85Z", gold);
    path("M-28 -85L-9 -75V-380L-28 -373Z", "#ffe095");
    path("M9 -75L28 -85V-373L9 -380Z", "#d16b13");
    path("M0 0L-28 -85L-9 -75L0 -85L9 -75L28 -85Z", "#ffd8a2");
    path("M0 0L-9 -27H9Z", navy);
    path("M-28 -341H28V-359H-28Z", cream);
    path("M-28 -345H28V-350H-28Z", "#c18444");
    c.restore();
  }
  function camera(t: number) {
    c.save();
    const z = 0.42 + 0.62 * ease(3.55, 5.2, t) + 9 * pow(ease(5.3, 7.3, t), 3);
    c.scale(z, z);
    c.rotate(-0.22 + 0.22 * ease(4.4, 5.9, t));
    disk(270, "#ee9120");
    disk(278, cream, 1);
    path("M-242 -110H-100L-72 -164H72L100 -110H242V145H-242Z", "#091428");
    path("M-237 -110H-100L-72 -160H72L100 -110H237V-55H-237Z", "#f9d9a0");
    path("M-214 -110V-132H-152V-110M-37 -137H37V-111H-37Z", navy);
    path("M-235 127H235V139H-235Z", "#a8ad9f");
    disk(11, "#fa5a2e", 0, 191, -82);
    disk(138, "#07132a");
    disk(133, cream, 4);
    ticks(126, 120, 10, "#a4acb6");
    disk(110, "#49627e", 4);
    disk(103, "#223853");
    c.save();
    c.rotate(t * 1.3);
    for (let i = 0; i < 8; i++) {
      path("M0 -102Q85 -92 102 0L44 4L-22 -58Z", i % 2 ? "#314461" : "#273952");
      path("M0 -102L44 4", "#85929d", 1);
      c.rotate(tau / 8);
    }
    c.restore();
    disk(58, navy);
    disk(54, "#6482a0", 1);
    disk(12, "#ffffff66", 0, -26, -25);
    disk(5, "#fff6dc96", 0, -10, -14);
    c.restore();
  }
  function lens(t: number) {
    const entry = ease(2.1, 3.35, t);
    const r = 157 + 1200 * pow(ease(3.55, 4.95, t), 3);
    c.save();
    c.translate(660 * (1 - entry), -230 * (1 - entry));
    c.rotate(-0.8 + entry * 0.12);
    c.fillStyle = "#c08a44";
    c.fillRect(-16, r, 32, 290);
    c.fillStyle = "#f5cf84";
    c.fillRect(-13, r + 22, 8, 256);
    disk(r + 10, navy);
    disk(r + 8, cream, 4);
    disk(r, gold, 7);
    c.beginPath();
    c.arc(0, 0, r - 6, 0, tau);
    c.clip();
    c.rotate(0.8 - entry * 0.12);
    halo(350, "#5579a7");
    camera(t);
    path("M-125 -3Q-120 -100 -29 -120", "#fff9eb7a", 6);
    c.restore();
  }
  function stars(t: number) {
    c.save();
    c.rotate(t * 0.06);
    starsBySize.forEach((points, j) => {
      const size = j + 1;
      const offset = t * size * 13 + pow(ease(6.3, 8, t), 2) * size * 150;
      const length = 1 + size * 23 * sin(PI * ease(6.3, 8, t));
      c.beginPath();
      for (const [x, y, d] of points) {
        const r = (d + offset) % 1050;
        c.moveTo(r * x, r * y);
        c.lineTo((r + length) * x, (r + length) * y);
      }
      c.lineWidth = size * 0.55;
      c.strokeStyle = size === 4 ? "#ffdb91" : "#d3e3ff9c";
      c.stroke();
    });
    c.restore();
  }
  function compass(t: number) {
    c.save();
    const z = 0.04 + 0.96 * (1 - pow(1 - ease(6.3, 8.5, t), 2));
    c.scale(z, z);
    c.rotate(-2.7 * (1 - ease(6.5, 8.9, t)) - 0.09 * (t - 9));
    disk(275, "#c79652", 2);
    ticks(265, 180, 19, cream);
    disk(224, "#17283f");
    disk(222, gold, 5);
    disk(211, cream, 1);
    c.fillStyle = cream;
    c.font = "600 26px Pretendard, sans-serif";
    c.textAlign = "center";
    for (const name of ["N", "E", "S", "W"]) {
      c.fillText(name, 0, -173);
      path("M0 -154L27 -25L0 0L-27 -25Z", "#607088");
      path("M0 -154V0L-27 -25Z", cream);
      c.rotate(PI / 2);
    }
    ticks(143, 120, 12, "#ffde91");
    c.rotate(-6 * (1 - ease(6.6, 8.4, t)) + 0.62 + 0.22 * sin(8 * t) * (1 - ease(8, 9.3, t)));
    path("M0 -187L29 0H-29Z", gold);
    path("M0 -187V0H-29Z", "#ed601c");
    path("M0 187L29 0H-29Z", cream);
    disk(19, navy);
    disk(11, gold);
    c.restore();
  }
  // 경도와 위도로 그린 해안선을 구면 위의 점으로 준비함
  const continents = new Path2D(
    "M-17 -15L-5 -36 13 -36 35 -30 43 -10 52 -12 41 4 33 27 18 35 9 19 10 4 -9 5Z M-10 -36L-9 -45 6 -54 16 -70 49 -65 71 -73 100 -76 136 -70 176 -64 164 -52 138 -48 124 -35 113 -21 105 -9 93 -23 79 -7 68 -25 50 -13 36 -34 23 -40 16 -38 5 -44Z M112 20L135 12 153 24 150 38 133 33 114 36Z M-170 -66L-140 -71 -107 -72 -72 -65 -55 -51 -79 -31 -89 -18 -76 -9 -96 -16 -115 -32 -130 -55Z M-81 -9L-57 -6 -35 7 -49 28 -68 55 -74 34 -79 14Z M-52 -84L-19 -76 -44 -60 -62 -74Z M128 -33L147 -46 141 -35Z M96 -5L122 2 138 5 125 9 105 7Z",
  );
  const land: number[][] = [];
  for (let lat = -80; lat <= 80; lat += 2) {
    const a = (lat * PI) / 180;
    for (let lon = -180; lon < 180; lon += 2 / cos(a)) {
      if (c.isPointInPath(continents, lon, -lat)) land.push([(lon * PI) / 180, sin(a), cos(a)]);
    }
  }
  function globe(t: number) {
    const rotation = 0.3 + 1.75 * ease(9.15, 12, t);
    const dive = pow(ease(11.25, 13.1, t), 3);
    const radius = 222 + 46 * ease(9.2, 11.7, t) + 1900 * dive;
    c.save();
    c.rotate(0.35 - 0.55 * ease(9.4, 12.8, t));
    c.translate(0, radius * 0.45 * dive);
    halo(radius * 1.45, "#ffad36");
    const g = c.createRadialGradient(-radius * 0.4, -radius * 0.5, 10, 0, 0, radius);
    g.addColorStop(0, "#37618a");
    g.addColorStop(0.85, "#122b4d");
    g.addColorStop(1, "#071429");
    disk(radius, g);
    disk(radius, cream, 2);
    c.strokeStyle = "#ffe8b247";
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = -5; i <= 5; i++) {
      const a = (i * PI) / 12;
      c.moveTo(-radius * cos(a), radius * sin(a));
      c.lineTo(radius * cos(a), radius * sin(a));
      const u = sin(a + (rotation % (PI / 12)));
      c.moveTo(0, -radius);
      for (let j = 0; j <= 60; j++) {
        const b = (j * PI) / 60;
        c.lineTo(radius * u * sin(b), -radius * cos(b));
      }
    }
    c.stroke();
    c.fillStyle = "#ffd487";
    c.beginPath();
    for (const [lon, y, x] of land) {
      const a = lon - rotation;
      if (cos(a) < 0) continue;
      const px = radius * x * sin(a),
        py = -radius * y,
        r = radius * 0.012;
      c.moveTo(px + r, py);
      c.arc(px, py, r, 0, tau);
    }
    c.fill();
    const marker = radius * cos(0.47) * sin(2.05 - rotation);
    if (t > 10) {
      c.translate(marker, -radius * sin(0.47));
      halo(52, "#ff911a");
      disk(10, gold);
      disk(18 + 30 * ((t - 10) % 1), cream, 1.5);
      spark(18);
    }
    c.restore();
  }

  return (t: number, w: number, h: number, away: number, x: number, y: number, bookWidth: number) => {
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    c.clearRect(0, 0, w, h);
    const small = w <= 760;
    const scale = Math.min(w, h) / 800;
    const ox = w * (0.5 + (small ? 0 : 0.2) * (1 - away));
    const oy = h * (0.49 + (small ? 0.17 : -0.015) * (1 - away));
    if (t < 12.98) {
      c.fillStyle = navy;
      c.fillRect(0, 0, w, h);
      c.save();
      c.translate(ox, oy);
      c.scale(scale, scale);
      halo(790, "#24476c");
      stars(t);
      if (t < 4.95) {
        const follow = 1 - ease(1.6, 2.9, t);
        c.translate(108 * sin(1.65 * t - 1.35) * follow, 74 * cos(2.5 * t) * follow);
        map(t);
        if (t > 2.1) lens(t);
      } else if (t < 7.05) {
        c.save();
        c.globalAlpha = 1 - ease(6.25, 7.05, t);
        camera(t);
        c.restore();
      }
      if (t > 6.35 && t < 10.05) {
        c.save();
        c.globalAlpha = 1 - ease(9.3, 10.05, t);
        compass(t);
        c.restore();
      }
      if (t > 9.3) {
        c.save();
        c.globalAlpha = ease(9.3, 10.05, t);
        globe(t);
        c.restore();
      }
      c.restore();
    }
    if (t > 12.05) {
      c.save();
      if (t < 12.98) {
        c.beginPath();
        const dive = pow(ease(11.25, 13.1, t), 3);
        const offset = (222 + 46 + 1900 * dive) * (0.45 * dive - sin(0.47)) * scale;
        c.arc(
          ox + offset * sin(0.2),
          oy + offset * cos(0.2),
          Math.hypot(w, h) * ease(12.05, 12.98, t),
          0,
          tau,
        );
        c.clip();
      }
      const page = ease(17.5, 18.85, t);
      const unit = bookWidth / 800;
      const fw = w * (1 - page) + unit * 122 * page;
      const fh = h * (1 - page) + unit * 84 * page;
      c.translate(x, y);
      // 왼쪽 면의 네 모서리로 수렴시키며 페이지 원근에 맞춰 수평선을 기울임
      c.beginPath();
      c.moveTo((-w / 2) * (1 - page) - 36 * unit * page, -fh / 2);
      c.lineTo((w / 2) * (1 - page) + 50 * unit * page, -fh / 2 + 18 * unit * page);
      c.lineTo((w / 2) * (1 - page) + 56 * unit * page, fh / 2);
      c.lineTo(-fw / 2, fh / 2 - 28 * unit * page);
      c.closePath();
      c.clip();
      c.transform(1, 0.19 * page, 0, 1, 0, 0);
      drawValley(c, t - 12.05, fw, fh);
      c.restore();
    }
    const shade = c.createLinearGradient(0, 0, small ? 0 : w, small ? h : 0);
    shade.addColorStop(0, "#09152af5");
    shade.addColorStop(0.31, "#09152ac9");
    shade.addColorStop(0.6, "#09152a00");
    c.globalAlpha = 1 - away;
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    const edges = c.createLinearGradient(0, 0, 0, h);
    edges.addColorStop(0, "#07132caa");
    edges.addColorStop(0.28, "#07132c00");
    edges.addColorStop(0.79, "#07132c00");
    edges.addColorStop(1, "#07132cf5");
    c.fillStyle = edges;
    c.fillRect(0, 0, w, h);
  };
}
