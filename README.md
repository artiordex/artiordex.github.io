<!--
=============================================================================
파일명: README.md
경로: README.md
목적: 민시우 포트폴리오의 구성과 실행 방법을 안내함
작성자: AI전략팀
작성일: 2025-12-11
수정일: 2026-12-28
=============================================================================
-->

# 민시우 · Shiwoo Min

디자인·컨설팅·개발을 함께 소개하는 GitHub Pages용 정적 포트폴리오임

## 페이지 구성

- `/`에서 기존 직무 카드형 홈을, `/inside/`에서 이름·기록·질문·제작·서명의 5장면 자기소개를 제공함 `/executive/`와 `/curiosity/`는 비교용 시안으로 검색 대상에서 제외함
- 두 홈은 `src/partials/about.html`의 짧은 자기소개와 포스터 형태의 SVG 부엉이를 공유함 소개 아래 링크는 각 홈에서 관리함
- `src/scripts/now.ts`에서 서울 기준 요일별 12개 시간대의 기분과 표정을 편집하고 `src/data/moods.json`에 번역을 맞춤 서울 시각은 브라우저 시계로 갱신하고 GitHub 활동은 버튼을 누른 경우에만 공개 이벤트 최대 100건을 서울 날짜 기준으로 집계함
- 빠른 메뉴에서 디지털 명함과 커피챗을 사용함 연락처 수정 시 `src/data/contact-card.json`의 vCard와 `assets/images/contact-qr.svg`에 담긴 연락처를 함께 갱신함 커피챗은 메일 초안 링크임
- About 인사말은 처음 보일 때 한 번 타이핑하고 언어 변경 시 다시 표시함 부엉이의 키 입력, 마이크 조절, 말하기 및 반짝임은 8초 주기로 이어지며 동작 줄이기 설정에 따라 멈춤
- `index.html`에서 공통 포트폴리오, 채널 및 연락처를 관리함
- `src/data/gallery.json`의 순서대로 홈과 모아보기에 Projects 등록 목록과 기존 공개 작업이 겹치는 28개를 영어 등록명으로 표시함 WebDemos는 판 그림을 사용한 카드 한 장으로 연결함 각 작업의 `roles`에 분야를 공백으로 구분함 `url` 또는 펼쳐 볼 요약인 `note` 중 하나만 지정함
- `scripts/gallery.mjs`에서 카드 식별자와 연결 주소, 도안, 상세 페이지 누락 여부를 확인함 `src/partials/archive.html`에서 탐색 도구를 공유하고 `src/scripts/archive.ts`에서 직무·주제 필터와 검색어를 주소에 반영함
- `projects/{이름}/index.html`에 프로젝트별 문제와 설계, 체험, 결과를 작성함 상세 주소는 `/projects/{이름}/`이며 다음 프로젝트 링크는 대표 작업 7개 안에서 순환함
- `vite.config.mjs`에서 프로젝트 디렉터리별 HTML을 빌드함 `<!-- partial:이름 -->` 위치에 `src/partials/이름.html` 내용을 삽입함
- 기본 홈 첫 화면의 소셜 아이콘과 두 홈의 채널에서 [Shiver | Digital Log](https://artiordex.notion.site/Shiver-Digital-Log-23f92a86c03b8073abbbfb5ee14be57e)로 연결함 YouTube는 @artiordex 채널로 연결함

- 헤더에서 한국어·영어·일본어·중국어 간체·독일어·스페인어를 선택함 `src/data/portfolio-translations.json`에 메뉴와 히어로 소개 문구, About 본문과 태그 5개, 탐색 도구 번역을 관리함 Inside의 장면별 문구는 `src/data/hero-translations.json`에서 관리함 프로젝트 본문과 Journal 원문은 한국어로 유지함
- 책장을 넘기며 PLAN, SKETCH 순서로 다음 장면의 메모를 보여 줌 16.4초부터 책 속 `WHAT IF?`를 확대해 18초에 화면을 채우고 같은 SVG의 `W`만 남긴 뒤 `H`, `Y`, `?`를 차례로 입력함

## 기록 관리와 공유

- `src/partials/journal.html`에서 작업·일상 노트를 따로 관리함 `#journal-work`와 `#journal-life`가 각각의 시작점임
- 각 글의 첫 문단에 `id="note-영문이름"`을 붙임 글 제목을 고쳐도 이미 공유한 주소를 유지하도록 ID는 유지함 새 글은 기존 `details`와 같은 형식으로 추가함
- `/inside/#note-meeting`에서 주간 보고서 노트에서 `/inside/?view=design`의 예시로 이동함 `/inside/#note-reading`으로 배운 내용을 정리하는 습관에 관한 글을 직접 펼침 글 주소 복사는 검색어나 현재 열린 프로젝트 값을 포함하지 않음
- Journal은 정적 HTML에서 바로 읽을 수 있는 글만 담음 Notion 원문을 가져오거나 개인 기록장의 주소를 노출하지 않음
- 정리 습관과 자전거에 관한 두 편은 개인 소개를 바탕으로 쓴 초안임 공개 전 문구와 채널의 Notion 방문자 권한을 확인함

## 링크와 상태

- `/inside/?view=notes`로 책상, `/inside/?view=design`으로 주간 보고서 자동화 예시, `/inside/?view=build`로 서명을 확인함 기본 재생은 40초 뒤 정지함
- `/?field=consulting&case=insight#work`에서 대표 작업을 열고 Esc로 닫음 `case`를 제외한 주소와 분야를 보존하며 화면 밖 카드 또는 선택한 필터로 초점을 복구함
- `/projects/?role=개발&topic=데이터·자동화&q=한난`처럼 공개 목록의 직무·주제·검색어를 공유함 검색어가 주소와 방문 기록에 포함되므로 민감한 정보를 입력하지 않도록 함
- 테마, 언어, 모션 설정을 브라우저 로컬 저장소에 보관함 Inside는 방문할 때마다 자동 재생하며 장면을 지정한 주소는 해당 장면에서 시작함 프로젝트 체험 입력값과 읽던 위치는 같은 문서에서 이동할 때만 복원함 입력값을 서버에 제출하지 않음 메일은 기기의 메일 앱과 주소 복사로 연결함

## 스타일과 동작

- `/inside/#expertise`에서 나를 소개합니다·생각하는 방식·내가 믿는 가치 중 하나를 누르면 선택한 편을 확대해 재생함 나머지 두 편은 오른쪽에 배치하고 740px 이하에서는 아래에 표시함 같은 영상을 눌러 일시정지와 재생을 전환하고 종료·닫기·Esc로 세 편의 표지로 돌아감
- 재생을 누르면 세 카드와 제목이 각자의 경로를 따라 1,280ms 동안 이동함 종료하거나 닫으면 1,370ms 동안 같은 경로를 거꾸로 돌아감 다른 편을 누르면 큰 화면은 그대로 두고 다음 영상이 준비된 뒤 540ms 동안 교체함 동작 줄이기 환경에서는 배치를 즉시 바꿈
- `src/data/expertise-translations.json`에서 여섯 언어의 제목, 마무리 문구, 설명, 자막, 재생 및 오류 안내를 관리함 재생 중 언어를 바꾸면 현재 시각을 유지하면서 음성, 그림 안의 글자와 자막을 함께 교체함 480px 미만의 영상에서는 긴 문장을 `|`에서 나눠 읽음
- `assets/media/<편명>-<언어>.mp3`는 선택한 편에만 연결함 음소거 상태는 편과 언어를 전환할 때 유지되며 음성을 받지 못해도 자막과 영상은 계속 재생함 사이트 실행에 외부 음성 API나 인증 키가 필요하지 않음
- Google Cloud Chirp 3 HD Aoede의 녹음에 언어별 기존 발화 속도의 1.1배를 적용함 [음성 편집 절차](docs/how-i-work.ko.md)에서 캐시 재사용과 외부 요청 단계를 구분함
- `src/data/film-tracks.json`의 편명과 언어별 `times`는 자막 다섯 구간의 경계 시각 6개임 단위는 초이며 0부터 33까지 증가함 `mouth`는 같은 음성의 프레임별 부리 열림 정도로 0~9 숫자 990개를 기록함 좁은 화면에서 두 부분으로 나뉘는 자막은 `splits`에 구간별 전환 시각을 기록함 음성 교체 시 세 값을 함께 갱신함
- `scripts/expertise-owl.ts`가 About의 SVG 원화를 바탕으로 표정과 동작을 그리며 `scripts/expertise-film.ts`가 K-motion 장면과 시간축을 구성함 편당 33초, 30fps임 각 편의 첫 프레임을 표지로 사용하며 마지막 자세를 여기에 맞춤
- 재렌더링은 Python 3, K-motion 렌더러, FFmpeg가 있는 환경에서 `node scripts/render-expertise.mjs <render_video.py 경로> <design|strategy|technology>`로 실행함 마지막 인수에 0~989를 추가하면 해당 프레임만 PNG로 출력함 전체 렌더링 결과는 출력된 `.verify/` 하위 폴더에서 확인한 뒤 편별 WebP, WebM, MP4만 교체함
- `assets/media`에 같은 이름의 960×540 WebP 표지, VP9 WebM과 H.264 MP4 영상을 둠 Vite는 완성본을 복사하므로 사이트를 빌드할 때 영상 렌더러가 필요하지 않음
- Sass의 SCSS 문법과 `@use`로 홈 `src/scss/main.scss`와 상세 `src/scss/project.scss`를 구성함 Vite가 배포용 CSS를 `dist/css`에 생성함
- `src/scss/base/_portfolio.scss`의 CSS 변수로 [5색 팔레트](https://coolors.co/palette/000000-14213d-fca311-e5e5e5-ffffff)와 다크 모드를 관리함 반응형 기준은 `src/scss/abstracts/_viewport.scss`에 정의함
- `src/scripts/main.ts`에서 모바일 메뉴와 주소 복사를 제어함 `theme.ts`와 `section-nav.ts`는 홈과 프로젝트 상세에서 공유함
- `src/scripts/animations/hero/stage.ts`와 `src/scss/components/_portfolio-motion.scss`에서 제목과 대표 작업 카드를 5.6초 간격으로 전환함 첫 화면이 뷰포트를 벗어나거나 탭이 숨겨지면 자동 재생을 중단함
- 갤러리는 큰 화면 5열에서 모바일 2열까지 바뀜 작업을 반복하지 않고 마지막 행에서 다음 섹션으로 연결함 `src/scripts/animations/gallery.ts`에서 표지가 화면에 들어올 때만 도형을 재생함 28개 도안이 마우스 진입과 키보드 초점에 각기 다른 동작으로 반응함 동작 줄이기와 갤러리 일시정지는 기본 반복과 개별 반응에 함께 적용함
- 대표 작업 이외의 표지는 `scripts/card-art.mjs`가 프로젝트별로 생성함 스크롤이 해당 카드에 가까워지면 도안 코드를 불러옴 모듈 로드 지연·실패 및 스크립트 차단 시 빌드한 `/images/cards/`의 SVG를 표시함
- `src/scripts/reader.ts`에서 빌드 시 포함한 상세 본문을 대화 상자로 열고 기존 상세 URL은 직접 접속과 JavaScript 비활성 환경에 유지함
- `src/scripts/examples.ts`에서 각 프로젝트의 체험 예시를 브라우저 안에서 실행함 외부 API와 인증 키를 사용하지 않음
- `assets/images`의 SVG는 프로젝트 표지임 `data-art`를 붙인 SVG는 Vite가 HTML에 삽입하고 참조 ID에 파일명을 붙임 `shiwoo-portfolio.png`는 링크 공유용 이미지임
- 본문은 Pretendard Variable, 영문 대제목은 Anton을 사용함 두 서체와 OFL 라이선스는 `assets/fonts`에 포함함
- `ShiwooText.woff2`는 Pretendard Variable의 사이트 문자 부분집합임 원본 글꼴과 저작권·OFL 고지는 유지함 글을 추가하면 `uv run scripts/subset-font.py`로 다시 만들 수 있음 부분집합에 없는 글자는 원본으로 표시함

## 로컬 실행

배포 환경은 Node.js 22임

```sh
npm ci
npm run dev
```

## 배포 전 확인

GitHub Pages에서는 검증 후 `scripts/pages-home.mjs`로 모션 소개를 `/`와 `/inside/`에 배치하고 직무 카드형 홈을 `/classic/`에 보존함

[확인 경로와 로컬 검증 결과](docs/release-check.md)를 참조함

브라우저 설치와 의존성 설치는 다운로드가 허용된 환경에서 실행함 설치된 경우 `npm run verify`부터 시작함

```sh
npx --no-install playwright install chromium
npm run verify
npm run preview -- --host 127.0.0.1 --port 5227 --strictPort --outDir .verify/site
```

- `npm run verify`는 소스와 시험의 타입, Vite 빌드, Chromium 통합 시험을 순서대로 실행함 `.verify/site`와 로컬 5196번 포트를 사용하며 기존 `dist`는 유지함
- `npm test`는 직전 `.verify/site`를 사용함 `RELEASE_URL`은 같은 빌드를 제공하는 로컬 HTTP 서버로만 지정할 수 있음
- Playwright의 실패 추적도 `.verify` 안에 보관함 게시 경로로는 정적 빌드만 사용함 `npm run build`의 출력은 `dist`임
- `tests/performance.spec.ts`는 390×844 CSS 픽셀에서 동작 줄이기 설정으로 첫 로드의 압축 해제 후 바이트 수를 검사함 혼합 요청은 로컬 동시 8개로 240회 실행함 운영 응답 시간과 구분함

### 수동 확인 항목

- 기본 테마와 다크 모드에서 모바일 메뉴 이동과 Esc 닫기, 키보드로 프로젝트 열기와 다음 프로젝트 이동을 확인함
- 상세 주소로 바로 접속해도 표지와 글이 보이며 JavaScript를 꺼도 목차와 본문, 저장소 링크를 사용할 수 있음
- 가로 881px 화면에서 프로젝트 보기 문구가 한 줄로 표시되는지 확인함
- 첫 화면에서 카드 스와이프와 장면 버튼, 좌우 방향키로 직무를 바꿀 수 있음 일시정지 후 새로고침해도 정지 상태를 유지함
- 기기에서 동작 줄이기를 선택하면 정지 상태로 시작하며 재생 버튼을 눌러 현재 페이지에서 재생할 수 있음
- 모바일에서 컨설팅 장면 선택 후 영문 제목을 누르면 컨설팅 프로젝트 10개가 표시되어야 함 화면에서 각 단어의 띄어쓰기와 링크의 접근 가능한 이름이 일치해야 함
- 대표 작업 28개, 디자인 10개, 컨설팅 10개, 개발 25개로 필터링됨 한 프로젝트는 여러 분야에 속할 수 있음
- 1140px를 초과하는 화면에서 5열 6행으로 배치함 1025~1140px는 4열, 641~1024px는 3열, 640px 이하는 2열로 표시함
- local-vllm에서 중복 문단을 묶으면 인용 6개, Kinsight에서 B 가입자를 50명으로 바꾸면 두 화면 모두 10%임
- ConnectWon에서 13시 시작은 기존 예약과 겹치고 15시 시작은 예약 가능함 ARTIORDEX에서 질문별로 연결된 글 2개를 표시함
- AgapeCare는 직원, 보호자, 홈페이지 방문자에게 각각 준비 사항, 활동 소식, 프로그램 소개를 표시함
- KMCP에서 입찰 공고를 고르면 나라장터로 연결되는 예시가 보이고 vector-engine에서 180°를 선택하면 왼쪽이 거리 0으로 맨 위에 표시됨

## 게시와 복구

- `vite.config.mjs`에서 공개할 정적 자원을 명시함 표지·글꼴·공유 이미지를 변경할 때 포함 목록과 라이선스를 함께 확인함 예전 사진이나 개인 시안을 `assets`에 두어도 빌드에 자동으로 복사되지 않음 공개 저장소 자체의 파일은 별도로 확인함
- `main` 대상 PR에서는 읽기 권한으로만 검증함 승인된 `main` 푸시에서 검증이 성공하면 같은 정적 결과를 게시 전용 작업에 전달함 해당 작업에만 `contents: write`를 부여함 기존 `gh-pages` 게시 방식을 유지함
- 검증이 실패하면 게시 단계를 건너뜀 게시 후 문제가 발견되면 직전 정상 리비전과 차이를 확인하고 원인 변경만 되돌리는 PR을 검증한 뒤 승인된 절차로 재게시함 로컬 작업 트리와 브랜치 이력을 강제로 초기화하지 않음
- 게시 확인 경로는 `/`, `/inside/`, `/projects/`, `/projects/insight/`, `/sitemap.xml`과 존재하지 않는 주소임 마지막 주소는 404 상태와 복귀 링크를 제공해야 함

## 개발·AI 안내

- 정적 사이트 런타임에서 외부 LLM을 호출하지 않음
- 콘텐츠 초안·용어 일관성·로고/자산 동기화에만 `~/projects/ars-archive/08_Knowledge/Glossary`, `~/projects/ars-archive/assets`, `kproject mark-sync`, `~/projects/toolkit/.venv/bin/toolkit`을 재사용함
- 해당 콘텐츠 작업은 CAST `medium`과 Toolkit Responses 게이트웨이를 경유함
