/*
파일명: render-expertise.mjs
경로: scripts/render-expertise.mjs
목적: About 원화를 K-motion에 전달하고 웹용 무음 영상과 표지를 준비함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/
import { readFileSync, mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { resolve, relative, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
const [renderer, scene, frame] = process.argv.slice(2);
const scenes = ["design", "strategy", "technology"];
const index = scenes.indexOf(scene);
if (!renderer || index < 0 || (frame !== undefined && (!/^\d+$/.test(frame) || Number(frame) >= 990))) {
  throw Error("node scripts/render-expertise.mjs <render_video.py> <design|strategy|technology> [0..989]");
}

function extract(partial, pattern) {
  const source = readFileSync(join(root, "src/partials", partial), "utf8");
  const match = source.match(pattern);
  if (!match) throw Error("원화가 없습니다 " + partial);
  return match[0];
}
const portrait = extract("about.html", /<svg id="profile-portrait"[\s\S]*?<\/svg>/);
const mark = extract("icons.html", /<symbol id="mark"[\s\S]*?<\/symbol>/);
const temp = join(root, ".verify");
mkdirSync(temp, { recursive: true });
const out = mkdtempSync(join(temp, scene + "-"));
const source = join(out, "video.ts");
const factory = relative(out, join(root, "scripts/expertise-film")).replaceAll("\\", "/");
writeFileSync(source, `import { createFilm } from "${factory}";
export default createFilm(${JSON.stringify(portrait)}, ${JSON.stringify(mark)});`);
console.log(out);
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: "inherit" });
const render = (dest, ...args) => run("python3", resolve(renderer), source, join(out, dest), ...args);
const still = (file, n) => render(file, "--frame", String(990 * index + n));

if (frame !== undefined) {
  still("frame.png", Number(frame));
} else {
  render("master.mp4", "--scene", scene);
  still("cover.png", 0);
  const encode = (src, ext, ...opts) => run("ffmpeg", "-v", "error", "-n", "-i", join(out, src),
    "-vf", "scale=960:540:flags=lanczos", "-an", ...opts, join(out, scene + "." + ext));
  encode("cover.png", "webp", "-frames:v", "1", "-c:v", "libwebp", "-quality", "93");
  encode("master.mp4", "mp4", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    "-crf", "18", "-threads", "5", "-preset", "medium", "-g", "90");
  encode("master.mp4", "webm", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "29",
    "-row-mt", "1", "-threads", "5", "-cpu-used", "3", "-g", "120");
}
