# insta-card-generator

주제 한 줄 → 에디토리얼 인스타그램 카드뉴스 한 세트(1080×1350 PNG + 캡션 + 캔바 편집용 PPTX).
API 키 없이도 동작합니다(무료 Openverse 이미지 + 그라데이션 폴백). 고퀄 이미지는 Pexels/Replicate 키 선택.

클로드 코드 / 헤르메스 같은 에이전트의 **스킬**로도, 그냥 **CLI 스크립트**로도 쓸 수 있습니다.

## 요구사항

- **Node.js 18+** (`fetch`, ESM 사용)
- **Chromium 계열 브라우저** (헤드리스 렌더용)
  - macOS: Google Chrome
  - Linux: `chromium` / `google-chrome` (`apt install chromium` 등) 또는 헤르메스의 `hermes postinstall`이 깔아주는 브라우저
  - 경로가 특이하면 `CHROME_PATH=/path/to/chrome` 환경변수로 지정
- 폰트(Pretendard)는 레포에 **내장**되어 있어 따로 설치 불필요

## 원격 PC에서 바로 실행

```bash
git clone https://github.com/<OWNER>/insta-card-generator.git
cd insta-card-generator

# 1) 샘플로 바로 렌더 (out/ 에 slide-01..08.png, deck.html, _montage.png, caption.md)
./run.sh sample/content.json out

# 2) 편집 가능한 PPTX까지 (Canva import용) — pptxgenjs 자동 설치
./run.sh sample/content.json out --pptx
```

`run.sh`가 node·브라우저 유무를 점검하고 렌더( + 선택적 PPTX)를 실행합니다.

## 직접 호출

```bash
node scripts/render.mjs <content.json> <out-dir>       # PNG/덱/몽타주/캡션
node scripts/build-pptx.mjs <content.json> <out-dir>   # 편집 가능한 deck.pptx
node scripts/upload-catbox.mjs <out-dir>/deck.pptx     # 공개 URL → Canva import
```

## 나만의 카드 만들기

`sample/content.json`을 복사해 수정하세요. 필드 설명은 [`reference/content-schema.md`](reference/content-schema.md),
스타일 규격은 [`reference/style-guide.md`](reference/style-guide.md), 캔바 내보내기는
[`reference/canva-editable-export.md`](reference/canva-editable-export.md) 참고.

## 고퀄 이미지(선택)

```bash
export PEXELS_API_KEY=...        # 무료. 실사 스톡 사진
export REPLICATE_API_TOKEN=...   # AI 생성 이미지(FLUX). 소액 충전 필요
```
키가 없으면 무료 Openverse → 그라데이션 순으로 폴백하므로 **키 없이도 항상 생성**됩니다.

## 구조

```
SKILL.md                  에이전트 스킬 정의(트리거 + 워크플로)
run.sh                    원클릭 실행 래퍼
sample/content.json       예시 콘텐츠(바이브 코딩 8장)
scripts/render.mjs        content.json → PNG/덱/몽타주/캡션
scripts/build-pptx.mjs    편집 가능한 PPTX
scripts/upload-catbox.mjs 파일 공개 호스팅
scripts/template.mjs      카드 템플릿 + 폰트/브라우저 탐지
scripts/images.mjs        이미지 소싱(Openverse/Pexels/Replicate/폴백)
assets/fonts/             Pretendard (내장)
reference/                스키마 · 스타일 · 캔바 가이드
```
