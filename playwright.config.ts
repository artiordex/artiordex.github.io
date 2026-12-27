/*
파일명: playwright.config.ts
경로: playwright.config.ts
목적: 로컬 정적 빌드에서 외부 연결 없이 사용자 여정을 확인함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import { defineConfig } from "@playwright/test";

const address = new URL(process.env.RELEASE_URL || "http://127.0.0.1:5196");
if (address.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(address.hostname)) {
  throw new Error("로컬 미리보기만 시험할 수 있습니다");
}
export default defineConfig({
  testDir: "./tests",
  outputDir: "./.verify/results",
  // 각 시험은 별도 브라우저 컨텍스트에서 동작하며 긴 접근성 시험을 여러 작업자에 배분함
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  forbidOnly: true,
  use: {
    baseURL: address.origin,
    viewport: { width: 1440, height: 900 },
    locale: "ko-KR",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    launchOptions: { args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1"] },
  },
  webServer: process.env.RELEASE_URL ? undefined : {
    command: "npm run preview -- --host 127.0.0.1 --port 5196 --strictPort --outDir .verify/site",
    // 일부 로컬 방화벽은 열리지 않은 포트의 사전 요청을 지연시키므로 Vite의 시작 출력을 사용함
    wait: { stdout: /Local:.*127\.0\.0\.1/ },
    timeout: 15000,
    reuseExistingServer: false,
  },
});
