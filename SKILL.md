---
name: insta-card-generator
description: 인스타그램 카드뉴스를 자동 제작하고 Canva에서 편집 가능하게 내보내는 스킬. 주제만 주면 웹 조사 → 대본 작성 → 에디토리얼 카드 8장 렌더(1080×1350 PNG) → 편집용 PPTX/Canva 임포트까지 처리. "카드뉴스 만들어줘", "인스타 카드 뉴스", "카드 뉴스 제너레이터", "card news generator", "슬라이드 만들어줘", "캐러셀 만들어", "캔바로 카드뉴스" 등을 언급할 때 활성화.
---

# 인스타 카드뉴스 제너레이터

주제 한 줄 → 에디토리얼 인스타 카드뉴스 한 세트(PNG 8장 + 캡션 + 캔바 편집본).
API 키 없이도 동작(Openverse 무료 이미지 + 그라데이션 폴백). 고퀄 이미지는 Pexels/Replicate 키 선택.

## 동작 순서

```
1. 주제·페르소나 파악      (사용자에게 받기)
2. 웹 조사                WebSearch — 최신 뉴스/통계/출처 수집
3. 대본 작성              content.json 생성 (reference/content-schema.md 준수)
4. 카드 렌더              node scripts/render.mjs <content.json> <out>
5. (선택) 편집본 내보내기  node scripts/build-pptx.mjs → catbox → Canva
6. 결과 확인              _montage.png / deck.html 사용자에게 보여주기
```

## 1. 주제·페르소나 파악

사용자에게 없으면 물어본다: **주제**, **페르소나/핸들**(예 `@maker.evan`), **장수**(기본 8), **톤/포인트색**.
영상 예시 트리거: *"나는 메이커 에반이고 바이브 코딩 주제로 카드뉴스 만들어줘. 클로드 코드 스킬 관련으로. 8장."*

## 2. 웹 조사

`WebSearch`로 주제의 최신 뉴스·통계·인용을 모은다. 카드마다 쓸 **숫자(stat)**와 **출처(sources)**를 확보.
출처는 캡션과 신뢰도에 쓰이므로 실제 기사 제목으로 기록.

## 3. 대본 작성 (content.json)

`reference/content-schema.md`를 읽고 작성. 구성: `cover`(1) + `content`(6) + `closing`(1).
- 표지: 반전·선언·숫자로 hook
- 본문: 한 장 = 한 메시지, 통계는 `stat`으로 강조
- `imageQuery`는 **영어**로 (검색 품질↑), 슬라이드 톤에 맞게
- `accent` 포인트색 1개만, `caption`/`hashtags`/`sources` 채우기

작업 폴더 예: `insta/<slug>/content.json`, 출력은 `insta/<slug>/output/`.

## 4. 카드 렌더

```bash
node scripts/render.mjs insta/<slug>/content.json insta/<slug>/output
```
출력: `slide-01..NN.png` (1080×1350), `deck.html`(미리보기), `_montage.png`(전체 그리드), `caption.md`.
**렌더 후 `_montage.png`를 열어 레이아웃을 직접 확인**하고, 어색하면 content.json 고쳐 재렌더.

이미지 소스 우선순위(`imageSource`): `keyless`(기본, Openverse) / `stock`(PEXELS_API_KEY) / `ai`(REPLICATE_API_TOKEN).
키는 환경변수로. 없어도 그라데이션 배경으로 항상 생성됨.

## 5. (선택) 캔바 편집본

`reference/canva-editable-export.md` 참고. 영상의 골든 패스 = PPTX→catbox→Canva.
```bash
node scripts/build-pptx.mjs insta/<slug>/content.json insta/<slug>/output   # → output/deck.pptx
node scripts/upload-catbox.mjs insta/<slug>/output/deck.pptx                # → 공개 URL
```
그 URL/파일을 Canva에서 **파일 가져오기(Import)**. Canva MCP 연결 시 직접 업로드도 가능.
PPTX는 배경(스크림 구움) + **편집 가능한 텍스트 박스** 구조라 캔바에서 글자·색·위치 수정 가능.

## 6. 결과 확인 (필수)

`_montage.png` 또는 `deck.html`을 사용자에게 보여주고 피드백 받기. 게시 전 항상 눈으로 검증.

## 사전 준비 / 선택 세팅 (영상 기준)

- **필수 아님**: 키 없이 동작. 고퀄 이미지 원하면 `PEXELS_API_KEY`(무료) 또는 `REPLICATE_API_TOKEN`(~$5 충전).
- **GitHub 연동**(선택): 작업 폴더를 깃 레포로 올려두면 버전 관리/공유 편함. (`gh` CLI 로그인)
- **Canva 편집**(선택): Canva MCP 연결+로그인, 또는 PPTX 직접 Import.
- **렌더 의존성**: Google Chrome(헤드리스 렌더) + Pretendard 폰트(`~/Library/Fonts`). PPTX는 `pptxgenjs`(첫 실행 시 자동 설치).

## 파일

- `scripts/render.mjs` — content.json → PNG/deck/montage/caption
- `scripts/build-pptx.mjs` — 편집 가능한 deck.pptx
- `scripts/upload-catbox.mjs` — 파일 공개 호스팅
- `scripts/images.mjs` / `scripts/template.mjs` — 이미지 소싱 / 카드 템플릿
- `reference/content-schema.md` · `canva-editable-export.md` · `style-guide.md`
