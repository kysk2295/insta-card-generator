# Canva 편집본 내보내기 (골든 패스)

영상의 핵심: 클로드 코드로 만든 카드를 **캔바에서 그대로 수정 가능하게** 만든다.

## 골든 패스

```
content.json → (scrim 구운 배경 + 편집 가능한 텍스트) → deck.pptx → catbox 호스팅 → Canva Import
```

### 1. 편집 가능한 PPTX 빌드

```bash
node scripts/build-pptx.mjs <content.json> <output-dir>
```

- 각 슬라이드 = **배경 이미지(스크림 구워짐)** + **편집 가능한 텍스트 박스**
- 스크림(하단 그라데이션)은 HTML 전용이라, jpg 가독성을 위해 배경에 미리 구워 넣는다
- 텍스트는 Pretendard 폰트의 실제 텍스트 박스 → Canva에서 글자/색/위치 수정 가능
- 출력: `<output-dir>/deck.pptx`

### 2. Canva로 가져오기 — 두 가지 방법

**A. 직접 업로드 (가장 간단)**
1. Canva → 디자인 만들기 → **파일 가져오기(Import)** → `deck.pptx` 선택
2. 슬라이드별 텍스트가 편집 가능한 상태로 열림

**B. catbox 호스팅 후 가져오기 (영상 방식 / 자동화용)**
```bash
URL=$(node scripts/upload-catbox.mjs <output-dir>/deck.pptx)
echo "$URL"   # https://files.catbox.moe/xxxx.pptx
```
그 URL을 Canva Import 또는 Canva MCP로 가져온다.

**C. Canva MCP (선택)**
- 설정 → 커넥터 → 맞춤 설정 → MCP에 **Canva MCP** 연결 + 로그인
- 연결되면 Claude가 직접 Canva에 업로드/디자인 생성 가능

## 폰트 임베드 (선택, 고급)

Canva에 Pretendard가 없으면 비슷한 폰트로 대체된다. 완전 일치를 원하면
LibreOffice(`soffice`)로 폰트를 PPTX에 임베드:

```bash
soffice --headless --convert-to pptx:"Impress MS PowerPoint 2007 XML:EmbedFonts" deck.pptx
```

(LibreOffice 미설치 시 생략 — Canva 기본 한글 폰트로도 충분)

## 검증

PPTX가 의도대로 나왔는지 보려면 (LibreOffice 있을 때):
```bash
soffice --headless --convert-to pdf deck.pptx   # PDF로 눈으로 확인
```
없으면 `output/_montage.png`(렌더 결과)로 레이아웃을 확인하고 Canva에서 미세 조정.
