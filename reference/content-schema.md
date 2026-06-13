# content.json 스키마

카드뉴스 1세트를 정의하는 JSON. `scripts/render.mjs`와 `scripts/build-pptx.mjs`가 읽는다.

```jsonc
{
  "topic": "VIBE CODING",          // 표지 kicker / 캡션 제목
  "handle": "MAKER EVAN",          // 모든 슬라이드 byline 기본값
  "accent": "#C6F24E",             // 포인트 컬러 (라임/시안/핑크 등)
  "imageSource": "keyless",        // keyless(기본) | stock(Pexels우선) | ai(Replicate우선)
  "caption": "인스타 캡션 본문…",   // caption.md 로 출력
  "hashtags": "#바이브코딩 #vibecoding …",
  "sources": ["Axios — …", "Hostinger — …"],  // 출처 (캡션/신뢰도용)
  "slides": [ /* 6~8장 권장, 최대 10장 */ ]
}
```

## 슬라이드 role

| role | 용도 | 쓰는 필드 |
|------|------|-----------|
| `cover` | 표지(1장) | `kicker`, `title`, `sub?`, `imageQuery` |
| `content` | 본문(4~6장) | `kicker`, `title`, `sub?`, `stat?`, `statLabel?`, `imageQuery` |
| `closing` | 마무리/인용(1장) | `title`, `sub?`, `imageQuery?`(없으면 solid black) |

## 슬라이드 필드

- `kicker` — 상단 라벨 (영문 대문자 권장: DATA, TOOL, CAUTION…)
- `title` — 핵심 문장. `\n`으로 줄바꿈. cover는 크게 렌더됨
- `sub` — 보조 설명 한 줄
- `stat` — 큰 숫자 강조 (예 `"46%"`, `"27만"`). 있으면 title 폰트가 작아짐
- `statLabel` — 숫자 아래 설명 (`\n` 줄바꿈 가능)
- `imageQuery` — 배경 이미지 검색어 (영어가 검색 품질↑). 비우면 그라데이션
- `image` — 로컬 이미지 경로를 직접 지정 (검색 생략)
- `byline` — 이 슬라이드만 byline 덮어쓰기

## 작성 가이드 (영상 기준)

- **표지 hook**: 반전·선언·숫자로 궁금증 유발 ("바이브 코딩, 이미 표준이 됐다")
- **본문**: 한 장 = 한 메시지. 통계는 `stat`으로 시각화
- **imageQuery**: 슬라이드 주제와 톤을 영어로 ("dark terminal command line", "retro neon arcade")
- **closing**: 한 문장 인용 + byline. 배경은 solid black이 깔끔
- **총 8장**이 영상 기본값 (표지1 + 본문6 + 마무리1)
