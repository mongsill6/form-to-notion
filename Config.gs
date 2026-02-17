/**
 * form-to-notion 설정
 * 
 * 사용 전 아래 값들을 본인 환경에 맞게 수정하세요.
 */

const CONFIG = {
  // ── Notion API ──
  NOTION_API_KEY: 'ntn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  NOTION_API_VERSION: '2022-06-28',
  DATABASE_ID: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',

  // ── 재시도 설정 ──
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 1000, // 첫 번째 재시도 대기(ms), 이후 지수 백오프

  // ── 로그 시트 ──
  LOG_SHEET_NAME: 'sync-log',

  // ── 폼 필드 → Notion 프로퍼티 매핑 ──
  // key: Google Form 항목 제목 (정확히 일치)
  // value: { property: Notion DB 프로퍼티명, type: 프로퍼티 타입 }
  //
  // 지원 타입: title, rich_text, select, multi_select, date, number, checkbox, url
  FIELD_MAP: {
    '이름':     { property: '이름',     type: 'title' },
    '이메일':   { property: '이메일',   type: 'rich_text' },
    '문의 유형': { property: '유형',     type: 'select' },
    '태그':     { property: '태그',     type: 'multi_select' },
    '문의 날짜': { property: '접수일',   type: 'date' },
    '수량':     { property: '수량',     type: 'number' },
    '약관 동의': { property: '동의 여부', type: 'checkbox' },
    '웹사이트':  { property: '링크',     type: 'url' },
  },

  // 매핑되지 않은 필드를 rich_text로 자동 저장할지 여부
  AUTO_MAP_UNMAPPED: true,
};
