/*
파일명: pages-home.mjs
경로: scripts/pages-home.mjs
목적: 검증된 두 홈을 GitHub Pages의 기본 주소와 기존 주소에 배치함
작성자: AI전략팀
작성일: 2026-12-28
수정일: 2026-12-28
*/
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { resolve } from "node:path";

const dir = resolve(process.argv[2] || ".verify/site");
const site = "https://artiordex.github.io/";
const read = name => readFileSync(resolve(dir, name), "utf8");
const original = read("index.html");
const inside = read("inside/index.html");
assert.ok(original.includes('class="text-link motion-intro"'));
assert.ok(inside.includes('id="profile-portrait"') && inside.includes('id="identity"'));
const home = inside.replace('href="/">포트폴리오 홈', 'href="/classic/">포트폴리오 홈')
  .replaceAll(site + "inside/", site);
assert.ok(home.includes('href="/classic/"'));
assert.ok(home.includes('rel="canonical" href="' + site + '"'));
const classic = original.replace('<head>', '<head>\n<meta name="robots" content="noindex,follow">')
  .replace('rel="canonical" href="' + site + '"', 'rel="canonical" href="' + site + 'classic/"');
mkdirSync(resolve(dir,"classic"), { recursive: true });
writeFileSync(resolve(dir,"classic/index.html"), classic);
writeFileSync(resolve(dir,"inside/index.html"), home);
writeFileSync(resolve(dir,"index.html"), home);
writeFileSync(resolve(dir,"sitemap.xml"), read("sitemap.xml").replace('  <url><loc>'+site+'inside/</loc></url>\n',''));
