# 에디토리얼 카드뉴스 스타일 가이드

영상에 나온 "editorial 스타일"을 코드로 재현한 규격.

## 캔버스

| 항목 | 값 |
|------|-----|
| 크기 | **1080 × 1350px** (인스타 4:5 세로) |
| 배경 | `#0A0A0B` (니어 블랙) |
| 포인트 컬러 | 기본 `#C6F24E` (라임) — `accent`로 변경 |
| 폰트 | **Pretendard** (`~/Library/Fonts`에서 로드) |
| 출력 | PNG (Chrome 헤드리스 렌더) |

## 레이어 구조 (위→아래)

1. **배경 이미지** — full-bleed, `object-fit:cover`, 살짝 어둡게(brightness .92)
2. **스크림** — 하단 그라데이션 (텍스트 가독성). 상단 살짝 + 하단 진하게
3. **그레인** — opacity 5% 노이즈 (필름 질감)
4. **프레임** — inset 48px, 1.5px 흰색 테두리 16% (잡지 느낌)
5. **카피** — 좌측 정렬, padding 96/84px

## 타이포 스케일

| 요소 | 크기 / 굵기 |
|------|------------|
| kicker (상단 라벨) | 30px / 800, letter-spacing, accent색 |
| title (본문) | 78px / 800, line-height 1.08 |
| title (cover) | 104px / 800 |
| title (closing) | 88px / 800 |
| sub | 38px / 500, 흰색 84% |
| stat (큰 숫자) | 150px / 900, accent색 |
| statLabel | 34px / 600 |
| byline | 26px / 600, letter-spacing .34em, 대문자, 흰색 62% |
| page (00/08) | 28px / 700, 우상단 |

## 슬라이드 역할별 배치

- **cover**: kicker 상단 → title 하단 정렬(크게) → byline
- **content**: kicker+bar 상단 → (stat) → title 하단 → sub. 우상단 페이지번호
- **closing**: 큰 따옴표 → 인용 title 중앙 → byline. 배경 solid black

## 톤 원칙

- 슬라이드마다 다른 배경이지만 스크림+그레인+프레임으로 **하나의 세트처럼** 묶임
- 색은 흑/백 + accent 1색만. 컬러 남발 금지
- 한 장에 한 메시지. 통계는 숫자를 키워서(stat) 시선 고정
