/*
=============================================================================
파일명: examples.ts
경로: src/scripts/examples.ts
목적: 프로젝트의 주요 개념을 네트워크 요청 없이 고정 예시로 보여줌
작성자: AI전략팀
작성일: 2026-12-22
수정일: 2026-12-27
=============================================================================
*/

function bindExample(
  root: ParentNode,
  selector: string,
  update: (input: HTMLInputElement | HTMLSelectElement) => void,
) {
  const input = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector);
  if (!input) return;
  const eventName = input instanceof HTMLSelectElement ? "change" : "input";
  input.addEventListener(eventName, () => update(input));
  update(input);
}

export function setupExamples(root: ParentNode = document) {
  const demos = [...root.querySelectorAll<HTMLElement>(".demo")];
  if (root instanceof HTMLElement && root.matches(".demo")) demos.unshift(root);

  for (const demo of demos) {
    bindExample(demo, "#merge", input => {
      const repeat = demo.querySelector<HTMLElement>(".repeat");
      const citationResult = demo.querySelector<HTMLOutputElement>("#citation-result");
      if (!repeat || !citationResult || !(input instanceof HTMLInputElement)) return;
      const merged = input.checked;
      repeat.hidden = merged;
      citationResult.value = merged ? "같은 문단 B를 한 번만 인용해 총 6개입니다." : "문단 B를 두 번 인용해 총 7개입니다.";
    });

    bindExample(demo, "#signup", input => {
      const count = demo.querySelector<HTMLElement>("#signup-count");
      const bar = demo.querySelector<HTMLMeterElement>("#signup-bar");
      const label = demo.querySelector<HTMLElement>("#signup-label");
      const rateResult = demo.querySelector<HTMLOutputElement>("#rate-result");
      if (!(input instanceof HTMLInputElement) || !count || !bar || !label || !rateResult) return;
      const rawSignups = Number(input.value);
      if (!Number.isFinite(rawSignups)) return;
      const min = Number(input.min) || 0;
      const max = Number(input.max) || 100;
      const signups = Math.min(max, Math.max(min, rawSignups));
      const rate = signups / 500 * 100;
      const difference = rate - 10;
      count.textContent = `${signups}명`;
      label.textContent = `${signups} / 500명`;
      bar.value = rate;
      rateResult.value = Math.abs(difference) < 0.0001 ? "두 화면의 가입률이 10%로 같습니다."
        : `A 10% · B ${rate.toFixed(1)}% — B가 ${Math.abs(difference).toFixed(1)}%p ${difference > 0 ? "높습니다" : "낮습니다"}.`;
    });

    bindExample(demo, "#request", input => {
      const route = demo.querySelector<HTMLOutputElement>("#route");
      if (!route) return;
      route.value = `AI 클라이언트 → KMCP → ${input.value}`;
    });

    bindExample(demo, "#booking", input => {
      if (!(input instanceof HTMLInputElement)) return;
      const timeWindow = demo.querySelector<HTMLElement>("#time-window");
      const result = demo.querySelector<HTMLOutputElement>("#availability");
      const slots = [...demo.querySelectorAll<HTMLElement>(".time-slots > span")];
      if (!timeWindow || !result || slots.length === 0) return;

      const rawStart = Number(input.value);
      const min = Number(input.min);
      const max = Number(input.max);
      if (!Number.isFinite(rawStart) || !Number.isFinite(min) || !Number.isFinite(max)) return;
      const start = Math.min(max, Math.max(min, rawStart));
      const end = start + 2;
      const period = `${start}시 – ${end}시`;
      timeWindow.textContent = period;
      input.setAttribute("aria-valuetext", period);

      let conflict = false;
      slots.forEach((slot, index) => {
        const hour = min + index;
        const selected = hour >= start && hour < end;
        slot.classList.toggle("chosen", selected);
        if (selected && slot.classList.contains("reserved")) conflict = true;
      });
      result.value = conflict
        ? "14시부터 15시까지 기존 예약과 겹칩니다."
        : "두 시간 모두 비어 있어 예약할 수 있습니다.";
    });

    bindExample(demo, "#reading", input => {
      const clues: Record<string, string> = {
        source: "원문과 계산 기준을 확인하는 두 기록입니다.",
        count: "인용과 예약에서 중복을 확인하는 두 기록입니다.",
        compare: "가입률과 예약 시간을 비교할 때 기준을 맞추는 두 기록입니다."
      };
      const result = demo.querySelector<HTMLOutputElement>("#reading-result");
      if (!result) return;
      demo.querySelectorAll<HTMLElement>("[data-topics]").forEach(item => {
        item.hidden = !(item.dataset.topics ?? "").split(/\s+/).includes(input.value);
      });
      result.value = clues[input.value] ?? "주제를 선택해 주세요.";
    });

    bindExample(demo, "#dataset-topic", input => {
      const result = demo.querySelector<HTMLOutputElement>("#record-count");
      if (!result) return;
      const records = new Set<string>();
      let rows = 0;
      demo.querySelectorAll<HTMLElement>("[data-record]").forEach(item => {
        item.hidden = input.value !== "all" && item.dataset.kind !== input.value;
        if (item.hidden) return;
        if (item.dataset.record) records.add(item.dataset.record);
        rows++;
      });
      result.value = `주제별 항목 ${rows}개 · 고유 자료 ${records.size}건`;
    });

    bindExample(demo, "#reader", input => {
      const messages: Record<string, string> = {
        staff: "준비 사항 · 참여 예정 8명. 화분 8개와 모종 8개를 온실에 준비해 주세요.",
        family: "오늘의 소식 · 오늘은 온실에서 바질 모종을 심고 직접 화분에 이름표를 달았습니다.",
        public: "프로그램 소개 · 매주 수요일 오후 2시, 함께 식물을 심고 가꾸는 시간입니다."
      };
      const result = demo.querySelector<HTMLOutputElement>("#notice");
      if (result) result.value = messages[input.value] ?? "안내 대상을 선택해 주세요.";
    });

    bindExample(demo, "#angle", input => {
      const degrees = demo.querySelector<HTMLElement>("#degrees");
      const needle = demo.querySelector<SVGPathElement>("#needle");
      const ranking = demo.querySelector<HTMLOutputElement>("#ranking");
      if (!(input instanceof HTMLInputElement) || !degrees || !needle || !ranking) return;
      const rawAngle = Number(input.value);
      if (!Number.isFinite(rawAngle)) return;
      const angle = Math.min(180, Math.max(0, rawAngle));
      degrees.textContent = `${angle}°`;
      needle.setAttribute("transform", `rotate(${-angle} 80 82)`);
      ranking.value = ["오른쪽", "위쪽", "왼쪽"]
        .map((direction, index) => ({
          direction,
          distance: 1 - Math.cos((angle - index * 90) * Math.PI / 180)
        }))
        .sort((a, b) => a.distance - b.distance)
        .map(({ direction, distance }) => `${direction}  ·  ${distance.toFixed(2)}`)
        .join("\n");
    });
  }
}
