# form-to-notion

Google Forms 응답을 Notion 데이터베이스에 자동 저장하는 Google Apps Script 프로젝트입니다.

## 주요 기능

- **실시간 연동** — `onFormSubmit` 트리거로 폼 제출 즉시 Notion에 반영
- **프로퍼티 타입 자동 변환** — title, rich_text, select, multi_select, date, number, checkbox, url
- **매핑 설정** — `Config.gs`에서 폼 항목 ↔ Notion 프로퍼티를 직관적으로 매핑
- **에러 핸들링** — 429 Rate Limit 지수 백오프 재시도, 매핑 실패 시 기본값 처리
- **동기화 로그** — 스프레드시트에 성공/실패 기록 자동 저장

## 파일 구조

```
form-to-notion/
├── Code.gs          # 트리거 핸들러, Notion API 호출, 필드 변환
├── Config.gs        # API 키, DB ID, 필드 매핑 설정
├── appsscript.json  # GAS 프로젝트 매니페스트
├── LICENSE          # MIT
└── README.md
```

## 설치 방법

### 1. Google Apps Script 프로젝트 생성

1. Google Forms에 연결된 스프레드시트를 엽니다
2. **확장 프로그램 → Apps Script** 클릭
3. `Code.gs`와 `Config.gs` 내용을 복사하여 붙여넣기

### 2. Notion 설정

1. [Notion Integrations](https://www.notion.so/my-integrations)에서 새 통합 생성
2. 대상 데이터베이스에 통합을 연결 (Share → Invite)
3. API 키와 데이터베이스 ID를 `Config.gs`에 입력

### 3. 필드 매핑

`Config.gs`의 `FIELD_MAP`을 본인 폼/DB에 맞게 수정:

```javascript
FIELD_MAP: {
  '폼 항목 제목': { property: 'Notion 프로퍼티명', type: '타입' },
  // ...
}
```

### 4. 트리거 설정

1. Apps Script 에디터 → **트리거** (시계 아이콘)
2. **+ 트리거 추가**
3. 함수: `onFormSubmit`, 이벤트: **폼에서**, 유형: **폼 제출 시**

## 지원 프로퍼티 타입

| 타입 | 설명 | 예시 값 |
|------|------|---------|
| `title` | 페이지 제목 | `홍길동` |
| `rich_text` | 텍스트 | `문의 내용입니다` |
| `select` | 단일 선택 | `CS 문의` |
| `multi_select` | 다중 선택 (쉼표 구분) | `결제, 환불` |
| `date` | 날짜 (ISO 8601) | `2026-02-17` |
| `number` | 숫자 | `3` |
| `checkbox` | 체크박스 | `동의`, `yes`, `true` |
| `url` | URL | `https://example.com` |

## 이커머스 활용 예시

### CS 문의 → Notion 칸반보드

고객 문의 폼 → Notion 칸반보드로 자동 생성. 접수/처리중/완료 상태를 드래그로 관리.

```javascript
FIELD_MAP: {
  '고객명':    { property: '고객명',    type: 'title' },
  '주문번호':  { property: '주문번호',  type: 'rich_text' },
  '문의 유형': { property: '상태',      type: 'select' },    // 접수 → 칸반 상태
  '문의 내용': { property: '내용',      type: 'rich_text' },
}
```

### 제품 피드백 → 피드백 DB

제품 리뷰/피드백 폼 응답을 Notion DB에 모아 분석.

```javascript
FIELD_MAP: {
  '제품명':   { property: '제품',   type: 'select' },
  '평점':     { property: '평점',   type: 'number' },
  '피드백':   { property: '내용',   type: 'rich_text' },
  '구매일':   { property: '구매일', type: 'date' },
}
```

### 입점 신청 → 파이프라인

셀러 입점 신청 폼 → Notion 파이프라인으로 심사 프로세스 관리.

```javascript
FIELD_MAP: {
  '업체명':     { property: '업체명',     type: 'title' },
  '대표자':     { property: '대표자',     type: 'rich_text' },
  '카테고리':   { property: '카테고리',   type: 'multi_select' },
  '홈페이지':   { property: '홈페이지',   type: 'url' },
  '약관 동의':  { property: '약관 동의',  type: 'checkbox' },
}
```

## 테스트

`Code.gs`의 `testCreatePage()` 함수를 스크립트 에디터에서 실행하여 매핑이 올바른지 확인할 수 있습니다.

## 라이선스

MIT
