/*
파일명: performance.spec.ts
경로: tests/performance.spec.ts
목적: 정적 페이지 첫 로드의 리소스 크기와 로컬 혼합 요청의 정상·오류 응답을 확인함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
for (const [path, budget] of [["/",500000],["/inside/",500000],["/projects/",300000],["/projects/insight/",300000]] as const) {
  test(`새 모바일 탭의 첫 로드 크기 · ${path}`, async ({page}) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const resources = await page.evaluate(() => ["navigation","resource"].flatMap(type =>
      (performance.getEntriesByType(type) as PerformanceResourceTiming[])
        .map(item => ({name: new URL(item.name).pathname, size: item.decodedBodySize}))));
    expect(resources.some(item => item.name.endsWith("/ShiwooText.woff2") && item.size > 0)).toBe(true);
    expect(resources.filter(item => /PretendardVariable|workspace.*webp/.test(item.name))).toEqual([]);
    const bytes = resources.reduce((sum,item) => sum + item.size,0);
    console.log(path, bytes, "decoded bytes", resources.length, "requests");
    expect(bytes).toBeLessThan(budget);
  });
}

test("로컬 혼합 요청 240건 · 동시 8개 · 없는 페이지 후 정상 응답 복구", async ({baseURL}) => {
  // 외부 호스트와 리다이렉트를 제외하며 운영 사이트에는 이 요청을 보내지 않음
  const base = new URL(baseURL!);
  if (base.protocol !== "http:" || !["127.0.0.1","localhost"].includes(base.hostname)) throw new Error("로컬 전용 시험");
  const paths = ["/", "/inside/", "/projects/?q=Kgraph", "/projects/insight/", "/missing-release-example/", "/projects/"];
  const timings: number[] = [];
  const failures: string[] = [];
  let expected404 = 0;
  await Promise.all(Array.from({length:8},async () => {
    for (let n = 0; n < 30; n++) {
      const path = paths[n % paths.length];
      const missing = path === paths[4];
      const start = performance.now();
      const response = await fetch(new URL(path,base), {
        headers: { Accept: "text/html" }, redirect:"manual", signal: AbortSignal.timeout(5000),
      });
      const html = await response.text();
      timings.push(performance.now() - start);
      if (response.status !== (missing ? 404 : 200) || !html.includes("<main") ||
          (missing && !html.includes("페이지를 찾을 수 없습니다"))) failures.push(path+" "+response.status);
      if (missing && response.status === 404) expected404++;
    }
  }));
  timings.sort((a,b) => a-b);
  const percentile = (p:number) => timings[Math.ceil(timings.length * p) - 1].toFixed(2);
  console.log("loopback HTTP", timings.length, "p50", percentile(.50), "ms p95", percentile(.95), "ms max", percentile(1), "ms");
  expect(failures).toEqual([]);
  expect(expected404).toBe(40);
  expect(timings).toHaveLength(240);
});
