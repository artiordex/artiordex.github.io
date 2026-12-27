/*
파일명: vite.config.mjs
경로: vite.config.mjs
목적: 정적 포트폴리오의 에셋 경로와 GitHub Pages 빌드를 설정함
작성자: AI전략팀
작성일: 2026-12-22
수정일: 2026-12-28
*/

import voiceTracks from "./src/data/film-tracks.json" with { type: "json" };
import cards from "./src/data/gallery.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildGallery } from "./scripts/gallery.mjs";
import { defineConfig } from "vite";

// 상세 페이지를 실제 하위 디렉터리로 빌드해 GitHub Pages에서도 직접 접근할 수 있게 함
const site = "https://artiordex.github.io";
const projects = cards
  .filter(card => card.url?.startsWith("/projects/"))
  .map(({ slug }) => [slug, resolve(__dirname, "projects", slug, "index.html")]);
const pages = ["/", "/inside/", "/journal/work/", "/journal/life/", "/projects/", ...projects.map(([name]) => `/projects/${name}/`)];
// 공개 페이지에서만 같은 작성자와 대표 주소를 참조함 개인 기록장 주소는 별도로 수집하지 않음
function publicMetadata(html) {
  const url = html.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
  if (!url || !pages.some(path => site + path === url)) return html;
  const author = {
    "@type": "Person", "@id": site + "/#about", name: "민시우", alternateName: "Shiwoo Min",
    url: site + "/", knowsAbout: ["디자인", "컨설팅", "개발"],
  };
  const profile = url === site + "/" || url === site + "/inside/";
  const data = {
    "@context": "https://schema.org",
    "@type": profile ? "ProfilePage" : (url === site + "/projects/" || url.startsWith(site + "/journal/")) ? "CollectionPage" : "Article",
    url, inLanguage: "ko-KR",
    name: html.match(/<title>([^<]+)<\/title>/)?.[1],
    description: html.match(/<meta name="description" content="([^"]+)"/)?.[1],
    ...(profile ? { mainEntity: author } : { author }),
  };
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return html.replace("</head>", () =>
    `  <link rel="canonical" href="${url}" />\n    <script type="application/ld+json">${json}</script>\n  </head>`);
}

// 상세 문서를 빌드할 때 함께 읽어 홈에서 추가 요청 없이 열 수 있게 함
function projectTemplates() {
  return projects.map(([slug, path]) => {
    const source = readFileSync(path, "utf8");
    const title = source.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1];
    const article = source.match(/<article>[\s\S]*?<\/article>/)?.[0];
    const links = source.match(/<p class="tools">[\s\S]*?(?=<\/aside>)/)?.[0];
    if (!title || !article || !links) throw new Error("프로젝트 본문 누락 " + slug);
    return `<template data-case="/projects/${slug}/" data-title="${title.replaceAll('"', "&quot;")}">${article}<div class="resources">${links}</div></template>`;
  }).join("\n");
}

function expandPartials(html) {
  return html.replace(/<!-- partial:([\w-]+) -->/g, (_, name) => {
    const partial = readFileSync(new URL(`./src/partials/${name}.html`, import.meta.url), "utf8");
    return expandPartials(partial.trim());
  });
}

// 직접 그린 SVG만 HTML에 넣어 각 요소를 움직이고 도안 간 패턴 ID 충돌을 방지함
function inlineArtwork(html) {
  const graphic = /<img data-art src="\/images\/([\w-]+)\.svg"[^>]*>/g;
  return html.replace(graphic, (_, name) => {
    const source = readFileSync(new URL(`./assets/images/${name}.svg`, import.meta.url), "utf8");
    return source.slice(source.indexOf("<svg "))
      .replace("<svg ", '<svg aria-hidden="true" class="art" ')
      .replace(/(id="|href="#|url\(#)([\w-]+)/g, `$1${name}-$2`);
  });
}

// 기존 홈은 그대로 두고 비교안에서 공통 메뉴와 실제 작업 목록을 참조함
function includeHomeSections(html) {
  if (!html.includes("<!-- home:")) return html;
  const home = readFileSync(resolve(__dirname, "index.html"), "utf8");
  const sections = {
    header: ["<header", "</header>"],
    work: ['<section class="wrap section work"', "</section>"],
    channels: ['<section class="channels"', "</section>"],
    contact: ["<footer", "</footer>"],
    reader: ["<dialog", "</dialog>"],
  };
  return html.replace(/<!-- home:(\w+) -->/g, (_, name) => {
    const [begin, end] = sections[name];
    const start = home.indexOf(begin);
    const finish = home.indexOf(end, start);
    if (start < 0 || finish < 0) throw new Error("홈 구간 누락 " + name);
    return home.slice(start, finish + end.length);
  });
}

export default defineConfig(() => {
  const gallery = buildGallery(projects);
  return {
    plugins: [{
      name: "portfolio-html",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          html = html.replace(/<!-- journal:(work|life) -->/, (_, key) => {
            const source = readFileSync(resolve(__dirname, "src/partials/journal.html"), "utf8");
            const section = source.split(`id="journal-${key}"`)[1].split("</div>")[0];
            const notes = [...section.matchAll(/<details>\s*<summary>(.*?)<\/summary>([\s\S]*?)<\/details>/g)];
            if (!notes.length) throw new Error("기록 누락 " + key);
            return notes.map(([, title, body]) => `<article><h2>${title}</h2>${body}</article>`).join("");
          });
          const content = expandPartials(includeHomeSections(html).replace("<!-- project-templates -->", projectTemplates));
          return publicMetadata(inlineArtwork(gallery.render(content.replace(/^ +(?=<)/gm, ""), html.includes('class="index-head"'))));
        },
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const svg = gallery.stills.get(req.url.split("?")[0]);
          if (!svg) return next();
          res.writeHead(200, { "Content-Type": "image/svg+xml" });
          res.end(svg);
        });
      },
      generateBundle() {
        // 작업 폴더의 사진과 시안을 공개하지 않도록 배포에 필요한 정적 자원만 포함함
        const files = [
          "favicon/sparrow.png", "images/shiwoo-portfolio.png", "images/contact-qr.svg",
          ...["design", "strategy", "technology"].flatMap(name =>
            ["webp", "webm", "mp4"].map(ext => `media/${name}.${ext}`)),
          ...Object.keys(voiceTracks).filter(key=>/^(design|strategy|technology)-(ko|en|ja|zh-CN|de|es)$/.test(key))
            .map(key=>"media/"+key+".mp3"),
          "fonts/Anton-Latin.woff2", "fonts/Anton-OFL.txt",
          "fonts/ShiwooText.woff2", "fonts/PretendardVariable.woff2", "fonts/Pretendard-OFL.txt",
          ...projects.map(([slug]) => `images/${slug}.svg`),
        ];
        for (const fileName of files) {
          this.emitFile({ type: "asset", fileName, source: readFileSync(resolve(__dirname, "assets", fileName)) });
        }
        for (const [path, source] of gallery.stills) {
          this.emitFile({ type: "asset", fileName: path.slice(1), source });
        }
        const links = pages.map(path => `  <url><loc>${site}${path}</loc></url>`).join("\n");
        this.emitFile({ type: "asset", fileName: ".nojekyll", source: "" });
        this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n` });
        this.emitFile({
          type: "asset", fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${links}\n</urlset>\n`,
        });
      },
      configurePreviewServer(server) {
        // GitHub Pages의 직접 접근과 같은 404 상태를 로컬에서도 확인함
        const file = resolve(server.config.build.outDir, "404.html");
        const paths = [...pages, "/executive/", "/curiosity/"];
        const html = new Set(paths.map(path => path + "index.html"));
        return () => server.middlewares.use((req, res, next) => {
          const path = req.url.split("?")[0];
          if (html.has(path) || path === "/404.html" || !req.headers.accept?.includes("text/html")) return next();
          if (paths.includes(path + "/")) {
            res.writeHead(308, { Location: path + "/" + req.url.slice(path.length) });
            return res.end();
          }
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          res.end(readFileSync(file));
        });
      },
    }, {
      // 빌드 중 생성하는 정적 표지 경로는 Vite의 원본 파일 검색이 끝난 후 연결함
      name: "portfolio-stills",
      transformIndexHtml: {
        order: "post",
        handler(html) {
          if (!html.includes('id="archive"')) return;
          return [{ tag: "style", children: gallery.css, injectTo: "head" }];
        },
      },
    }],
    appType: "mpa",
    base: "/",
    publicDir: "assets",

    // JSON import 시 그대로 사용
    json: {
      stringify: false,
    },

    build: {
      // 빌드 결과물 디렉토리
      outDir: "dist",
      copyPublicDir: false,

      // 빌드 전 dist 초기화
      emptyOutDir: true,

      rollupOptions: {
        // 엔트리 HTML
        input: {
          main: resolve(__dirname, "index.html"),
          missing: resolve(__dirname, "404.html"),
          executive: resolve(__dirname, "executive/index.html"),
          curiosity: resolve(__dirname, "curiosity/index.html"),
          inside: resolve(__dirname, "inside/index.html"),
          workNotes: resolve(__dirname, "journal/work/index.html"),
          lifeNotes: resolve(__dirname, "journal/life/index.html"),
          archive: resolve(__dirname, "projects/index.html"),
          ...Object.fromEntries(projects),
        },
        output: {
          // JS 파일 해시 적용 (캐시 방지)
          entryFileNames: "scripts/[name].[hash].js",
          chunkFileNames: "scripts/[name].[hash].js",

          // CSS / 기타 자산 분리 출력
          assetFileNames: (assetInfo) => {
            if (assetInfo.name?.endsWith(".css")) {
              return "css/[name].[hash][extname]";
            }
            return "assets/[name].[hash][extname]";
          },
        },
      },
    },
  };
});
