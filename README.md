# Obsidian WaveDrom

Obsidian 노트 안의 `wavedrom` 코드블럭을 [WaveDrom](https://wavedrom.com) 다이어그램으로 렌더링하는 플러그인입니다.
타이밍 다이어그램(`signal`), 논리 회로(`assign`), 레지스터/비트필드(`reg`)를 모두 지원합니다.

## 사용법

````markdown
```wavedrom
{ signal: [
  { name: "clk",  wave: "p.....|..." },
  { name: "Data", wave: "x.345x|=.x", data: ["head", "body", "tail", "data"] },
  { name: "Req",  wave: "0.1..0|1.0" },
  {},
  { name: "Ack",  wave: "1.....|01." }
]}
```
````

읽기 모드와 라이브 프리뷰 모두에서 동작합니다. 문법은 WaveDrom의 WaveJSON 그대로이며
(따옴표 없는 키, 작은따옴표, 주석, 끝 쉼표 허용) [WaveDrom 튜토리얼](https://wavedrom.com/tutorial.html)의 예제를 그대로 붙여 넣으면 됩니다.

```wavedrom
{ reg: [
  { name: "IPO",   bits: 8, attr: "RO" },
  { bits: 7 },
  { name: "BRK",   bits: 5, attr: "RW", type: 4 },
  { name: "CPK",   bits: 1 },
  { name: "Clear", bits: 3, type: 5 },
  { bits: 8 }
]}
```

```wavedrom
{ assign: [
  ["out", ["|", ["&", ["~", "a"], "b"], ["&", ["~", "b"], "a"]]]
]}
```

다이어그램을 우클릭하면 SVG / PNG로 복사할 수 있습니다.

## 지원 기능

레이아웃은 공식 WaveDrom 엔진(v3.11)이 그대로 담당하므로 WaveDrom의 기능이 모두 동작합니다.

- **signal**: 모든 wave 문자(`p P n N h l H L 0 1 x z = 2~9 u d . |`), `data`, `period`, `phase`,
  그룹(중첩 배열), `node` + `edge` 화살표(스플라인/직각/라벨), `over` / `under`, piecewise(`pw`) 파형,
  `head` / `foot`(`text`, `tick`, `tock`, `every`), tspan 리치 텍스트,
  `config` (`hscale`, `skin`, `marks`, `hbounds`)
- **skin**: `default`, `narrow`, `narrower`, `narrowerer`, `lowkey`, `dark`
- **assign**: 논리 게이트 회로도 (logidrom)
- **reg**: 비트필드 다이어그램과 `config` 옵션 전체 (bit-field)

WaveDrom 에디터와의 유일한 차이: 소스는 데이터(JSON5)로만 해석하고 JavaScript로 실행하지 않습니다.
함수 호출이나 수식이 들어간 소스는 지원하지 않습니다.

## 설정

| 설정 | 설명 |
| --- | --- |
| Default skin | `config.skin`이 없는 타이밍 다이어그램의 스킨. `Auto`는 Obsidian 테마에 따라 `default` / `dark`를 선택 |
| Transparent background | 타이밍 다이어그램의 배경을 투명하게 |
| Fit to note width | 넓은 다이어그램을 노트 폭에 맞춰 축소 (끄면 가로 스크롤) |
| Invert register and logic diagrams in dark themes | 다크 스킨이 없는 `reg` / `assign` 다이어그램을 다크 테마에서 색 반전 |
| Alignment | 가운데 / 왼쪽 정렬 |

## 성능 설계

WaveDrom 렌더링 비용은 대부분 "거대한 SVG를 만들고 브라우저가 그 DOM을 구성하는 것"에서 나옵니다.
엔진을 다른 언어(WASM 등)로 다시 쓰는 것은 DOM 비용을 줄이지 못하고 호환성만 잃기 때문에,
TypeScript로 공식 엔진을 직접 번들하고 그 앞뒤를 최적화했습니다.

- **스킨 사전 컴파일**: 스킨의 심볼 약 220개를 최초 1회 SVG 문자열로 변환해 두고, 엔진에는 빈 스텁 스킨만 전달합니다.
  원본은 다이어그램마다 스킨 전체를 복사·직렬화합니다.
- **심볼 프루닝**: 다이어그램이 실제로 참조하는 심볼만 출력합니다. SVG 크기가 약 47–59 KB → 5–21 KB로 줄어듭니다.
- **LRU 캐시**: Obsidian은 편집·스크롤 중 코드블럭 프로세서를 반복 호출합니다. 같은 소스는 다시 렌더하지 않습니다.
- **동기 렌더링**: 워커나 지연 로딩 없이 바로 그리므로 레이아웃이 튀지 않습니다.
- **격리**: 다이어그램마다 id가 고유하고 CSS는 스코프가 지정되어, 여러 다이어그램·스킨이 한 노트에 있어도
  서로(그리고 Obsidian 테마와) 간섭하지 않습니다.
- 에디터·DOM 관련 코드를 제외하고 엔진 코어만 번들합니다.

측정값 (그룹이 있는 8-레인 다이어그램, 200회 평균):

| | 원본 WaveDrom | 이 플러그인 (최초) | 이 플러그인 (캐시) |
| --- | --- | --- | --- |
| SVG 생성 (Node 22) | 1.83 ms | 0.71 ms | 0.007 ms |
| 생성 + DOM 삽입 + 레이아웃 (Chromium) | 약 10–13 ms | 약 5–6 ms | 약 3.5–4 ms |

출력은 테스트 샘플 27종에서 원본 WaveDrom과 픽셀 단위로 동일함을 Chromium에서 확인했습니다.

## 설치

저장소에 빌드된 `main.js`가 포함되어 있습니다. GitHub에서 `main.js`, `manifest.json`, `styles.css` 세 파일을 받아
볼트의 `.obsidian/plugins/wavedrom-fast/` 폴더에 넣고 커뮤니티 플러그인에서 활성화합니다.

직접 빌드:

```sh
npm install
npm run build   # main.js 생성
npm test
```

`v1.0.0` 같은 태그를 push하면 GitHub Actions가 릴리스 파일을 만듭니다.

## 라이선스

MIT. WaveDrom, logidrom, bit-field, onml (MIT), JSON5 (MIT)를 포함합니다.
