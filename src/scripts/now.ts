/*
파일명: now.ts
경로: src/scripts/now.ts
목적: 서울 시각과 사용자가 요청한 공개 활동, 디지털 명함을 표시함
작성자: AI전략팀
작성일: 2026-12-27
수정일: 2026-12-27
*/
import contact from "../data/contact-card.json";
import { translate } from "./language";

const avatar = document.querySelector<HTMLElement>(".status-avatar")!;
const mood = avatar.closest(".mood")!;
mood.addEventListener("pointerenter", () => mood.classList.remove("dismissed"));
avatar.addEventListener("focus", () => mood.classList.remove("dismissed"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") mood.classList.add("dismissed");
});
const clock = document.querySelector<HTMLTimeElement>("#seoul-time")!;
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", weekday: "short" });
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const starts = [0, 6, 8, 9, 10, 12, 13, 15, 17, 18, 20, 22];
// 공통 24px 좌표계에서 첫 선은 윤곽, 두 번째 선은 주황색 포인트
const icons = [
  // 초승달과 별
  ["M10 4.5a7.7 7.7 0 1 0 9.5 9.5A7.6 7.6 0 0 1 10 4.5Z", "M16 5v5m-2.5-2.5h5"],
  // 졸린 눈
  ["M5 10q2.5 3 5 0m4 0q2.5 3 5 0M10 16a2 2.3 0 1 0 4 0a2 2.3 0 1 0-4 0", "M13 4.5h4l-4 3h4"],
  // 책과 책갈피
  ["M12 8Q8 5 4 6v11q4-1 8 2q4-3 8-2V6q-4-1-8 2v11", "M16 6v5"],
  // 계획
  ["M9 5.5H7q-1 0-1 1v12q0 1 1 1h10q1 0 1-1v-12q0-1-1-1h-2M9 4h6v3H9Z", "M9 13l2 2 4-5"],
  // 코드
  ["M8 8l-4 4 4 4m8-8 4 4-4 4", "M13.5 5.5l-3 13"],
  // 따뜻한 한 끼
  ["M4 11h16q-1 7-8 7t-8-7Zm5 8h6", "M9 8q-2-1 0-3m5 3q-2-1 0-3"],
  // 웃음
  ["M5 10q2.2-4 4.5 0m5 0q2.3-4 4.5 0M7 14q5 7 10 0", "M4 13h.8m14.4 0h.8"],
  // 탐구
  ["M16.5 10.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0ZM15 15l4.5 4.5", "M8 10q.4-2 2.5-2.5"],
  // 나뭇잎
  ["M7 17C2 9 12 6 19 5c0 8-2 16-12 12Z", "M5 19l9-9"],
  // 난감한 미소
  ["M5 10h4m3 0h3M6 14q4.5 6 9 1", "M18 6q-3.5 6 0 6t0-6Z"],
];
// 월요일부터 일요일까지, 각 행은 starts 순서
const week = [
  [
    [0, "꿈에선 아직 일요일이에요."],
    [1, "알람이랑 협상 중이에요."],
    [2, "출근길엔 기술 블로그 한 편."],
    [3, "이번 주 일정부터 펼쳐요."],
    [4, "월요일 회의, 핵심만 쏙."],
    [5, "오늘 제일 어려운 결정, 점심."],
    [1, "식곤증이 먼저 출근했네요."],
    [7, "이 기능, 안에서는 어떻게 돌까?"],
    [3, "내일 할 일 세 개만 적어요."],
    [6, "월요일 무사 통과!"],
    [7, "이제 제 프로젝트 차례예요."],
    [8, "오늘은 일찍 잘래요."],
  ],
  [
    [0, "화요일도 일단 자고 봐요."],
    [4, "어제 막힌 코드, 다시 볼까요?"],
    [7, "출근길에 아이디어 하나!"],
    [3, "메일함부터 비워볼게요."],
    [4, "지금은 딥워크 중이에요."],
    [5, "오늘은 국물 있는 걸로."],
    [8, "점심 먹고 한 바퀴 돌아요."],
    [7, "이거 자동화할 수 있겠는데요?"],
    [3, "수정한 곳 다시 확인 중."],
    [6, "저장하고 퇴근합니다."],
    [2, "강의 하나만 더 볼까요?"],
    [8, "배운 건 제 말로 적어둬요."],
  ],
  [
    [0, "수요일 새벽은 절전 모드."],
    [1, "눈은 떴는데 몸은 아직…"],
    [2, "어제 들은 강의, 한 줄로 요약 중."],
    [3, "이번 주 진도 체크!"],
    [7, "회의 전에 질문부터 적어요."],
    [5, "오늘 점심은 단골집으로."],
    [4, "오후 발표, 마지막 리허설."],
    [9, "분명 한 장만 고치려고 했는데…"],
    [6, "수요일도 거의 다 왔어요!"],
    [8, "퇴근길엔 잠시 멍 때려요."],
    [6, "자전거로 머리를 비워요."],
    [1, "이제 충전이 필요해요."],
  ],
  [
    [0, "목요일은 꿈에서 시작해요."],
    [1, "알람 한 번만 더요."],
    [8, "오늘은 느긋하게 출근해요."],
    [4, "밀린 답장부터 보낼게요."],
    [3, "숫자 하나까지 다시 봐요."],
    [5, "목요일엔 매콤한 게 당겨요."],
    [7, "오후엔 화면을 그려봐요."],
    [4, "예제 코드, 한 줄만 바꿔볼까?"],
    [9, "최종_진짜최종.pdf"],
    [6, "내일은 드디어 금요일!"],
    [7, "Codex랑 잠깐 놀다 갈게요."],
    [8, "내일의 저에게 메모 한 줄."],
  ],
  [
    [0, "금요일 꿈은 좀 더 달아요."],
    [6, "금요일이라 눈이 번쩍!"],
    [2, "이번 주에 배운 걸 꺼내 봐요."],
    [3, "이번 주 마감부터 확인해요."],
    [4, "오전에 끝내면 주말이 편해요."],
    [5, "금요일 점심은 좀 특별하게."],
    [1, "점심 먹으니 벌써 주말 기분."],
    [9, "지금 배포해도 될까요…?"],
    [3, "월요일의 저를 위해 인수인계 중."],
    [6, "퇴근! 노트북 닫습니다."],
    [6, "이번 주도 고생 많았어요!"],
    [7, "내일 알람은 꺼둘게요."],
  ],
  [
    [8, "내일은 늦잠 자도 되죠?"],
    [0, "알람 없는 아침, 최고예요."],
    [1, "이불이 놓아주질 않네요."],
    [7, "새 도구는 일단 눌러봐야죠."],
    [6, "자전거 타기 좋은 날일까요?"],
    [5, "운동 뒤엔 역시 든든한 한 끼."],
    [7, "오늘은 어디까지 가볼까요?"],
    [8, "잠깐 앉아 풍경 구경 중."],
    [4, "취미로 켠 노트북이에요. 진짜로."],
    [5, "저녁 메뉴는 취향껏!"],
    [9, "버그 하나만 잡고 끌게요."],
    [6, "토요일 밤은 조금 더 길게."],
  ],
  [
    [0, "일요일은 꿈도 느긋하게."],
    [0, "오늘은 더 잘 거예요."],
    [8, "눈만 뜨고 쉬는 중이에요."],
    [2, "책 몇 쪽 읽고, 제 말로 메모해요."],
    [6, "가볍게 산에 다녀올까요?"],
    [5, "일요일엔 느지막한 브런치."],
    [8, "오늘 일정은 빈칸이에요."],
    [7, "이번 주 메모를 다시 펼쳐요."],
    [9, "벌써 일요일 저녁이라고요?"],
    [3, "다음 주 일정만 살짝 볼게요."],
    [1, "월요일 생각은 아직 금지예요."],
    [8, "알람 맞추고 한 주를 닫아요."],
  ],
] as const;
const layers = avatar.querySelectorAll(".mood-emoji path");
const tip = document.querySelector<HTMLElement>("#mood-tip")!;
let localized: Promise<Map<string, string[]>> | undefined;
async function showMood(caption: string) {
  tip.textContent = caption;
  const lang = document.documentElement.dataset.language ?? "ko";
  const index = ["ko", "en", "ja", "zh-CN", "de", "es"].indexOf(lang);
  if (index < 1) return;
  try {
    localized ??= import("../data/moods.json").then(({default: rows}) =>
      new Map(rows.map(row => [row[0], row])));
    const words = await localized;
    if (tip.textContent === caption && document.documentElement.dataset.language === lang)
      tip.textContent = words.get(caption)?.[index] ?? caption;
  } catch {
    localized = undefined;
  }
}
function tick() {
  const now = new Date();
  clock.textContent = time.format(now);
  clock.dateTime = now.toISOString();
  const hour = Number(clock.textContent.slice(0, 2));
  const day = days.indexOf(weekday.format(now));
  const slot = starts.filter(start => start <= hour).length - 1;
  const [expression, caption] = week[day][slot];
  layers.forEach((layer, i) => layer.setAttribute("d", icons[expression][i]));
  void showMood(caption);
}
function updateMinute() {
  tick();
  window.setTimeout(updateMinute, 60000 - Date.now() % 60000);
}
updateMinute();
document.addEventListener("portfolio-language", tick);
document.addEventListener("visibilitychange", tick);

const card = document.querySelector<HTMLDialogElement>(".namecard")!;
const toggle = document.querySelector<HTMLButtonElement>(".quick-toggle")!;
if (document.getElementById("profile-portrait")) {
  card.querySelector(".card-logo use")!.setAttribute("href", "#profile-portrait");
  card.classList.add("with-owl");
}
let opener: HTMLButtonElement | undefined;
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-card]")) {
  if (!card.showModal) continue;
  button.hidden = false;
  button.onclick = () => {
    opener = button;
    card.showModal();
  };
}
card.addEventListener("close", () => {
  (opener?.getClientRects().length ? opener : toggle).focus({preventScroll: true});
});
card.addEventListener("click", event => {
  if (event.target !== card) return;
  const r = card.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) card.close();
});
card.querySelector<HTMLButtonElement>(".save-contact")!.onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([contact], {type:"text/vcard;charset=utf-8"}));
  link.download = "Shiwoo-Min.vcf";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};

const load = document.querySelector<HTMLButtonElement>("#load-activity")!;
const panel = document.querySelector<HTMLElement>("#activity")!;
const status = panel.querySelector("p")!;
const graph = panel.querySelector("ol")!;
let message = "";
let count = 0;
function localize() {
  const body = encodeURIComponent(translate("안녕하세요, 시우 님! 커피챗에서 나누고 싶은 이야기는"));
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-coffee]")) {
    link.href = "mailto:artiordex@gmail.com?subject=" + encodeURIComponent(translate("커피챗")) + "&body=" + body;
  }
  status.textContent = translate(message).replace("{n}", String(count));
}
localize();
document.addEventListener("portfolio-language", localize);

// 공개 이벤트 한 페이지에서 확인한 건수만 집계하며 누락된 기간을 0건으로 단정하지 않음
load.hidden = false;
load.onclick = async () => {
  panel.hidden = false;
  load.disabled = true;
  graph.hidden = true;
  message = "조회 중…";
  localize();
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch("https://api.github.com/users/artiordex/events/public?per_page=100",
      {signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer"});
    if (!res.ok) throw new Error();
    const events: unknown = await res.json();
    if (!Array.isArray(events)) throw new Error();
    const day = 86400000, offset = 9 * 3600000;
    const today = Math.floor((Date.now() + offset) / day);
    const start = today - 27;
    const bins = Array<number>(28).fill(0);
    for (const item of events) {
      const ms = Date.parse(item?.created_at);
      if (!Number.isFinite(ms)) throw new Error();
      const index = Math.floor((ms + offset) / day) - start;
      if (index >= 0 && index < bins.length) bins[index]++;
    }
    count = bins.reduce((a,b) => a+b, 0);
    message = "최근 공개 이벤트 최대 100건 중 28일 내 활동 {n}건";
    graph.replaceChildren(...bins.map((n,i) => {
      const bar = document.createElement("li");
      const date = new Date((start+i)*day).toISOString().slice(0,10);
      bar.title = date + " · " + n;
      bar.setAttribute("aria-label", bar.title);
      bar.style.setProperty("--level", (n / Math.max(1,...bins) * 100) + "%");
      return bar;
    }));
    graph.hidden = !count;
  } catch {
    message = "활동을 불러오지 못했어요. 다시 시도하거나 GitHub에서 확인해 주세요.";
  } finally {
    window.clearTimeout(timeout);
    load.disabled = false;
    localize();
  }
};
