/*
파일명: valley.ts
경로: src/scripts/animations/hero/valley.ts
목적: 원근 투영으로 계곡 비행과 산 능선의 시차를 그림
작성자: AI전략팀
작성일: 2026-12-26
수정일: 2026-12-26
*/
const { sin, cos, PI, exp } = Math;
const noise = (seed: number) => (sin(seed * 731.59) + 1) * 0.5;
const bend = (z: number) => 196 * sin(z / 465);
const trees = new Path2D(
  "M0 -1L.15 -.61 .08 -.64 .23 -.39 .14 -.43 .31 -.13 .18 -.17 .36 0H-.34L-.17 -.2 -.3 -.14 -.13 -.42 -.23 -.39 -.08 -.63 -.15 -.6Z",
);

export function drawValley(c: CanvasRenderingContext2D, t: number, w: number, h: number) {
  const scale = Math.min(w / 510, h / 720);
  c.scale(scale, scale);
  const sky = c.createLinearGradient(0, -450, 0, 80);
  sky.addColorStop(0, "#0f2647");
  sky.addColorStop(0.45, "#567795");
  sky.addColorStop(0.81, "#f8a450");
  sky.addColorStop(1, "#ffe6ac");
  c.fillStyle = sky;
  c.fillRect(-2400, -1200, 4800, 2400);
  const travel = t * 390;
  const eye = bend(travel);
  const yaw = (bend(travel + 580) - eye) / 580;
  const altitude = 118 + 155 * exp(-t * 0.85) + 24 * cos(2 * t);
  c.rotate(0.105 * sin(t * 1.06));
  c.translate(0, -42 + 44 * cos(t * 0.95));
  const sun = 92 - 210 * yaw;
  const glow = c.createRadialGradient(sun, -102, 45, sun, -102, 310);
  glow.addColorStop(0, "#ffcd58");
  glow.addColorStop(1, "#ffa83700");
  c.fillStyle = glow;
  c.fillRect(sun - 320, -430, 640, 640);
  c.fillStyle = "#fff2b9";
  c.beginPath();
  c.arc(sun, -102, 75, 0, PI * 2);
  c.fill();
  for (let i = 0; i < 35; i++) {
    const x = noise(i) * 2000 - 1000 - yaw * 275 - t * ((i % 5) + 1) * 7;
    const y = -340 + noise(i + 57) * 300;
    c.fillStyle = "#fff1bf55";
    c.beginPath();
    c.ellipse(x, y, 18 + noise(i + 20) * 130, noise(i + 4) * 3, 0, 0, PI * 2);
    c.fill();
  }
  const lake = c.createLinearGradient(0, 0, 0, 470);
  lake.addColorStop(0, "#ffd887");
  lake.addColorStop(0.42, "#6385a0");
  lake.addColorStop(1, "#122b49");
  c.fillStyle = lake;
  c.fillRect(-2400, 0, 4800, 1500);
  for (let i = 0; i < 98; i++) {
    const depth = 70 + ((i * 43 - (travel % 1600) + 1600) % 1600);
    const y = (altitude * 515) / depth;
    const x = sun + noise(i) * 160 - 80;
    c.fillStyle = "#ffe8a980";
    c.fillRect(x, y, noise(i * 13) * 95, 1 + y * 0.008);
  }

  // 같은 월드 좌표에 고정한 능선과 소나무를 먼 곳부터 투영함
  const far = Math.floor(travel / 165) + 22;
  for (let i = far; i >= 0; i--) {
    const z = i * 165;
    const d = z - travel;
    if (d < 18) break;
    const zoom = 515 / d;
    const base = zoom * altitude;
    const middle = (bend(z) - eye - yaw * d) * zoom;
    const haze = Math.min(1, d / 3500);
    const color = (near: number, far: number) => Math.round(near + (far - near) * haze);
    const ridge = "rgb(" + color(5, 228) + "," + color(21, 154) + "," + color(43, 104) + ")";
    const face = "rgb(" + color(18, 255) + "," + color(48, 181) + "," + color(74, 128) + ")";
    c.save();
    c.globalAlpha = Math.min(1, (3630 - d) / 180);
    c.translate(middle, base);
    c.scale(zoom, zoom);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const seed = i * 11 + side * 5;
      const foot = 112 + noise(seed) * 60;
      const peak = foot + 180 + noise(seed + 1) * 590;
      const height = 162 + noise(seed + 2) * 455 + Math.max(0, d - 1800) * 0.31;
      const ridgeY = (x: number) => {
        const fraction = (x - foot) / (peak - foot);
        return (
          -height *
          (fraction + 0.055 * sin(fraction * 18) + 0.038 * sin(fraction * 37) + 0.018 * sin(fraction * 89))
        );
      };
      if (middle * side + foot * zoom > (w / scale) * 0.65 + 140) {
        c.restore();
        continue;
      }
      const profile = new Path2D();
      profile.moveTo(foot, 0);
      for (let j = 1; j < 40; j++) {
        const x = foot + ((peak - foot) * j) / 40;
        profile.lineTo(x, ridgeY(x));
      }
      profile.lineTo(peak, -height);
      profile.lineTo(peak + 230, -height * 0.56);
      profile.lineTo(peak + 560, -height * 0.82);
      profile.lineTo(2200, -height * 0.7);
      profile.lineTo(2200, 1);
      profile.closePath();
      c.fillStyle = face;
      c.fill(profile);
      c.save();
      c.fillStyle = ridge;
      c.beginPath();
      c.moveTo(peak, -height);
      c.lineTo(peak - 112, -height * 0.41);
      c.lineTo(peak - 70, -height * 0.51);
      c.lineTo(foot, 0);
      c.lineTo(2200, 1);
      c.lineTo(2200, -height * 0.7);
      c.lineTo(peak + 560, -height * 0.82);
      c.lineTo(peak + 230, -height * 0.56);
      c.fill();
      if (d > 1400) {
        c.clip(profile);
        c.fillStyle = "rgba(255,231,186," + Math.min(0.92, (d - 1400) / 850) + ")";
        c.beginPath();
        c.moveTo(peak - 250, -height - 10);
        c.lineTo(peak + 110, -height - 10);
        c.lineTo(peak + 92, -height * 0.82);
        c.lineTo(peak + 11, -height * 0.94);
        c.lineTo(peak - 35, -height * 0.77);
        c.lineTo(peak - 24, -height * 0.89);
        c.lineTo(peak - 173, -height * 0.64);
        c.fill();
      }
      c.restore();
      if (d < 1480) {
        c.fillStyle = ridge;
        for (let j = 0; j < 25; j++) {
          const x = foot + 5 + j * 6;
          const y = Math.min(-7, ridgeY(x) + Math.min(height * 0.08, 15));
          const size = (13 + noise(j + seed) * 44) * Math.min(1, (1480 - d) / 480);
          c.save();
          c.translate(x, y + 5);
          c.scale(size * 0.66, size);
          c.fill(trees);
          c.restore();
        }
      }
      c.restore();
    }
    c.restore();
  }
  for (let j = 0; j < 6; j++) {
    const x = 420 - 120 * t + j * 42;
    const y = -130 + 25 * sin(0.9 * t + j) + j * 6;
    const flap = 9 * cos(6 * t + j);
    c.strokeStyle = "#14213d";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - 13, y + flap);
    c.quadraticCurveTo(x - 5, y - 3, x, y + 3);
    c.quadraticCurveTo(x + 5, y - 3, x + 13, y + flap);
    c.stroke();
  }
}
