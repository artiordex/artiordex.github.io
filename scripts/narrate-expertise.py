# 파일명: narrate-expertise.py
# 경로: scripts/narrate-expertise.py
# 목적: 세 편의 대본을 Google Cloud Aoede로 녹음하고 33초 자막과 부리 동작을 맞춤
# 작성자: AI전략팀
# 작성일: 2026-12-28
# 수정일: 2026-12-28

import argparse
from array import array
import base64
from hashlib import sha256
from html import escape
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / ".verify" / "aoede"
LOCALES = {"ko": "ko-KR", "en": "en-US", "ja": "ja-JP", "zh-CN": "cmn-CN", "de": "de-DE", "es": "es-ES"}
SCENES = {"design": [6, 13, 18, 26], "strategy": [6, 11, 17, 24], "technology": [6, 13, 20, 28]}
# 구간 사이의 상대적인 쉼과 마지막 화면을 바라보는 시간을 나눔
RESTS = {"design": [.92, 1.15, .47, 1.19, 1.86], "strategy": [.95, 1.25, 1, .98, 1.65],
         "technology": [.95, 1, 1.1, 1.22, 1.7]}
COPY = json.loads((ROOT / "src/data/expertise-translations.json").read_text(encoding="utf8"))
RATE = 24000
SECONDS = 33
FRAMES = SECONDS * 30
SPEECH_TEMPO = 1.1
API = "https://texttospeech.googleapis.com/v1/"


def make_take(film, lang):
    lines = [cue.replace("|", "").strip() for cue in COPY[film]["cues"][list(LOCALES).index(lang)]]
    if len(lines) != 5 or not all(lines):
        raise ValueError("대본은 다섯 구간이어야 함")
    # 화면의 브랜드 표기와 낭독용 발음을 분리함
    if lang == "ko":
        lines = [t.replace("AI로", "에이아이로") for t in lines]
    if lang == "en":
        # 문장 끝의 Min.을 minimum의 약어로 읽지 않게 함
        lines = [t.replace("Shiwoo Min.", "Shiwoo Minn.") for t in lines]
    if lang == "ja":
        lines = [t.replace("AIで", "エーアイで").replace("ミン・シウ", "ミン、シウ") for t in lines]
    if lang == "zh-CN":
        lines = [t.replace("Shiwoo Min", "希乌·闵") for t in lines]
    locale = LOCALES[lang]
    # 쉼표로 이어지는 3~4번째 구간은 같은 문장의 호흡을 유지함
    breaks = [570, 650, 390 if film == "design" else 650, 760]
    speech = "".join(escape(line, quote=False) + (f'<break time="{breaks[i]}ms"/>' if i < 4 else "")
                     for i, line in enumerate(lines))
    req = {
        "input": {"ssml": "<speak>" + speech + "</speak>"},
        "voice": {"languageCode": locale, "name": locale + "-Chirp3-HD-Aoede"},
        "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": RATE, "speakingRate": .97}
    }
    payload = json.dumps(req, ensure_ascii=False, sort_keys=True).encode()
    key = f"{film}-{lang}"
    folder = WORK / "takes" / (key + "-" + sha256(payload).hexdigest()[:16])
    return key, folder, req, payload, lines


def google(project, takes):
    # 브라우저와 빌드 산출물에 인증 정보를 전달하지 않음
    if not re.fullmatch(r"[a-z][a-z0-9-]{4,28}[a-z0-9]|[0-9]{6,20}", project):
        raise ValueError("Google Cloud 프로젝트 ID를 확인해야 함")
    auth = subprocess.run(["gcloud", "auth", "application-default", "print-access-token", "--quiet"],
                          capture_output=True, text=True, timeout=45)
    if auth.returncode or not auth.stdout.strip():
        raise ValueError("이 환경에서 gcloud auth application-default login 인증이 필요함")
    headers = {"Authorization": "Bearer " + auth.stdout.strip(), "x-goog-user-project": project,
               "Content-Type": "application/json; charset=utf-8"}

    def request(path, payload=None):
        try:
            with urlopen(Request(API + path, data=payload, headers=headers), timeout=90) as response:
                return json.load(response)
        except HTTPError as error:
            try:
                detail = json.loads(error.read()).get("error", {})
            except ValueError:
                detail = {}
            reason = next((d["reason"] for d in detail.get("details", []) if "reason" in d), "")
            raise ValueError(f"Google Cloud {path} HTTP {error.code} {detail.get('status','')} {reason}") from None

    voices = {v["name"] for v in request("voices").get("voices", [])}
    if missing := {req["voice"]["name"] for _, _, req, _, _ in takes} - voices:
        raise ValueError(f"해당 프로젝트에서 지원되지 않는 음성 {sorted(missing)}")
    print("선택한 언어의 Aoede 지원 확인", flush=True)
    for key, folder, _, payload, _ in takes:
        output = folder / "source.wav"
        if output.is_file():
            continue
        result = request("text:synthesize", payload)
        wav = base64.b64decode(result["audioContent"], validate=True)
        if not (wav.startswith(b"RIFF") and wav[8:12] == b"WAVE" and len(wav) > RATE):
            raise ValueError(f"{key} 응답 형식 확인 필요")
        folder.mkdir(parents=True, exist_ok=True)
        temp = output.with_suffix(".part")
        temp.write_bytes(wav)
        temp.replace(output)
        print(key, "녹음 저장", flush=True)


def pcm(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-xerror", "-i", str(path),
                                   "-ar", str(RATE), "-ac", "1", "-f", "s16le", "-"])
    samples = array("h", raw)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def energy(samples, width):
    return [math.sqrt(sum(n*n for n in samples[i:i+width]) / width) for i in range(0, len(samples), width)]


def opening(samples):
    levels = energy(samples, RATE // 30)
    peak = sorted(levels)[round(.949 * (FRAMES-1))]
    if peak < 200:
        raise ValueError("음량이 너무 작음")
    values = [max(0, min(1, (level - 86) / peak)) ** .57 for level in levels]
    return "".join(str(round(9 * (.18 * values[max(0, i-1)] + .55 * v + .27 * values[min(FRAMES-1, i+1)])))
                   for i, v in enumerate(values))


def mobile_splits(key, samples, times):
    # 화면 글자 수로 호흡 지점을 추정한 뒤 실제 발화 중 가까운 쉼을 찾음
    film, lang = key.split("-", 1)
    lines = COPY[film]["cues"][list(LOCALES).index(lang)]
    splits = {}
    for i, line in enumerate(lines):
        if "|" not in line:
            continue
        a, b = times[i:i+2]
        levels = energy(samples[round(a * RATE):round(b * RATE)], RATE // 100)
        threshold = max(35, sorted(levels)[int(len(levels) * .9)] * .035)
        speech = [j for j, level in enumerate(levels) if level > threshold]
        left, right = [len(re.sub(r"\W+", "", part)) for part in line.split("|")]
        expected = speech[0] + (speech[-1] - speech[0]) * left / (left + right)
        rests = [(abs((x+y)/2-expected) - min(22, y-x), (x+y)/2)
                 for x, y in zip(speech, speech[1:]) if y-x >= 6 and abs((x+y)/2-expected) <= 38]
        mark = min(rests)[1] if rests else expected
        splits[str(i)] = round(max(a+.85, min(b-.85, a + mark/100 - .1)), 2)
    return splits


def boundaries(samples, lines):
    # 대본 길이와 무음 길이를 함께 고려해 서로 다른 네 쉼을 순서대로 선택함
    levels = energy(samples, RATE // 100)
    threshold = max(22, sorted(levels)[int(len(levels) * .93)] * .022)
    active = [i for i, level in enumerate(levels) if level > threshold]
    if not active:
        raise ValueError("녹음에 발화가 없음")
    gaps = [(a/100, b/100) for a, b in zip(active, active[1:]) if b-a >= 14]
    weights = [len(re.sub(r"[\s,.!?。、「」“”·]", "", line)) for line in lines]
    start, end = active[0]/100, active[-1]/100
    candidates = [(0, start, [])]
    for i, weight in enumerate(weights):
        targets = gaps if i < 4 else [(end, end)]
        best = []
        expected = (end - start) * weight / sum(weights)
        for a, b in targets:
            penalties = [(score + ((a - prior - expected) / max(1.2, expected*.38))**2, cuts)
                         for score, prior, cuts in candidates if a - prior > .65]
            if not penalties:
                continue
            cost, cuts = min(penalties)
            silence = min(.70, b - a)
            best.append((cost - 5 * silence, b, cuts + [(a, b)]))
        candidates = best
    if not candidates:
        raise ValueError("구간 경계를 찾지 못함 WAV와 대본 확인 필요")
    return start, end, min(candidates)[2][:-1]


def prepare(take):
    key, folder, _, _, lines = take
    source = folder / "source.wav"
    samples = pcm(source)
    start, end, gaps = boundaries(samples, lines)
    if (folder / "cuts.json").exists():
        gaps = json.loads((folder / "cuts.json").read_text())
        if len(gaps) != 4 or not all(start < a <= b < end for a, b in gaps):
            raise ValueError("cuts.json에는 네 구간의 무음 시작·종료 시각이 필요함")
    starts = [start] + [b for _, b in gaps]
    ends = [a for a, _ in gaps] + [end]
    clips = []
    for a, b in zip(starts, ends):
        if b - a < .5:
            raise ValueError("문장 길이가 너무 짧음")
        clip = samples[max(0, round((a-.067)*RATE)):round((b+.095)*RATE)]
        clips.append(clip)
    # 이전 언어별 낭독 속도의 1.1배를 원음에 한 번만 적용하고 무음과 동작은 별도로 배분함
    duration = sum(map(len, clips)) / RATE
    speed = SPEECH_TEMPO * min(1.16, max(.82, min(.965, duration/22.35), duration/25.4))
    if not 15 < duration < 32:
        raise ValueError(f"{key} 낭독 속도 검토 필요 {duration:.2f}초")
    rendered = []
    for clip in clips:
        if sys.byteorder != "little":
            clip.byteswap()
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(RATE),
                                       "-ac", "1", "-i", "pipe:", "-af", f"atempo={speed:.6f}",
                                       "-f", "s16le", "-"], input=clip.tobytes())
        chunk = array("h", raw)
        if sys.byteorder != "little":
            chunk.byteswap()
        for j in range(240):
            chunk[j] = round(chunk[j]*j/240)
            chunk[-j-1] = round(chunk[-j-1]*j/240)
        rendered.append(chunk)
    spoken = sum(map(len, rendered))
    margin = SECONDS - spoken/RATE
    if margin < 1.35:
        raise ValueError(f"{key} 녹음이 너무 김")
    mixed = array("h", [0]) * round(RATE * min(1.55, margin / 7.4))
    times = [0]
    film = key.split("-")[0]
    targets, rests = SCENES[film], RESTS[film]
    for i, chunk in enumerate(rendered):
        mixed.extend(chunk)
        if i == 4:
            break
        remaining = (SECONDS*RATE - len(mixed) - sum(map(len, rendered[i+1:]))) / RATE
        average = remaining * rests[i] / sum(rests[i:])
        requested = targets[i] + .25 - len(mixed) / RATE
        pause = max(.92*average, min(average*1.11, requested))
        mixed.extend(array("h", [0]) * round(RATE*pause))
        times.append(round(len(mixed)/RATE - min(.21, pause/2), 2))
    times.append(SECONDS)
    if len(mixed) >= SECONDS*RATE:
        raise ValueError("음성 길이가 영상을 초과함")
    mixed.extend(array("h", [0]) * (SECONDS*RATE-len(mixed)))
    gain = min(27800/max(map(abs, mixed)), 2650 / math.sqrt(sum(x*x for x in mixed)/len(mixed)))
    mixed = array("h", (round(x*gain) for x in mixed))
    if sys.byteorder != "little":
        mixed.byteswap()
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        target = Path(tmp) / "voice.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-n", "-f", "s16le", "-ar", str(RATE), "-ac", "1",
                        "-i", "pipe:", "-codec:a", "libmp3lame", "-q:a", "2", str(target)],
                       input=mixed.tobytes(), check=True)
        decoded = pcm(target)
        if len(decoded) != RATE*SECONDS or any(max(map(abs,decoded[round(a*RATE):round(b*RATE)])) < 900
                                             for a, b in zip(times, times[1:])):
            raise ValueError(f"{key} 재생 길이 또는 음성 구간 오류")
        track = {"times": times, "mouth": opening(decoded), "splits": mobile_splits(key, decoded, times)}
        target.replace(folder / "voice.mp3")
    (folder / "track.json").write_text(json.dumps(track) + "\n")
    print(key, "입력", round(end-start,2), "구간", gaps, "자막", times)


def main():
    parser = argparse.ArgumentParser(description="How I Work · Google Cloud Chirp 3 HD Aoede")
    parser.add_argument("command", choices=["plan", "fetch", "prepare", "apply"])
    parser.add_argument("--project", help="Google Cloud 프로젝트 ID")
    parser.add_argument("--language", choices=LOCALES)
    parser.add_argument("--film", choices=SCENES)
    args = parser.parse_args()
    takes = [make_take(film, lang) for lang in LOCALES if not args.language or args.language == lang
             for film in SCENES if not args.film or args.film == film]
    new = [take for take in takes if not (take[1] / "source.wav").exists()]
    if args.command == "plan":
        for key, folder, req, _, _ in takes:
            print(key, req["voice"]["name"], folder.relative_to(ROOT), "저장됨" if (folder/"source.wav").exists() else "")
        print("새 요청", len(new), "SSML 포함 문자", sum(len(t[2]["input"]["ssml"]) for t in new))
    elif args.command == "fetch":
        if not args.project:
            parser.error("fetch 명령에는 --project가 필요함")
        if new:
            google(args.project, new)
    elif args.command == "prepare":
        for take in takes:
            prepare(take)
    else:
        meta = ROOT / "src/data/film-tracks.json"
        tracks = json.loads(meta.read_text(encoding="utf8"))
        files = {}
        for key, folder, _, _, _ in takes:
            path = folder / "voice.mp3"
            track = json.loads((folder / "track.json").read_text())
            times = track["times"]
            if len(times) != 6 or times[0] != 0 or times[-1] != SECONDS or not all(
                0 <= a < b <= SECONDS for a, b in zip(times, times[1:])
            ):
                raise ValueError(f"{key} 자막 경계 오류")
            decoded = pcm(path)
            if len(decoded) != SECONDS * RATE or opening(decoded) != track["mouth"]:
                raise ValueError(f"{key} 부리 동작과 녹음 불일치")
            if mobile_splits(key, decoded, times) != track["splits"]:
                raise ValueError(f"{key} 모바일 자막 시각을 다시 계산해야 함")
            tracks[key] = track
            files[key] = path.read_bytes()
        # 선택한 녹음 전체를 확인한 후에만 웹에서 읽는 파일을 갱신함
        for key, data in files.items():
            (ROOT / "assets/media" / f"{key}.mp3").write_bytes(data)
        meta.write_text(json.dumps(tracks, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf8")
        print(len(files), "편 로컬 반영")


if __name__ == "__main__":
    os.umask(0o077)
    try:
        main()
    except (OSError, ValueError, KeyError, URLError, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
