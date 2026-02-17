/**
 * form-to-notion — Google Forms → Notion 자동 연동
 *
 * onFormSubmit 트리거로 폼 응답을 Notion 데이터베이스에 페이지로 생성합니다.
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 트리거 핸들러
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 폼 제출 트리거
 * @param {Object} e - 폼 이벤트 객체
 */
function onFormSubmit(e) {
  const timestamp = new Date();
  let status = 'success';
  let detail = '';

  try {
    const responses = getFormResponses_(e);
    const properties = buildNotionProperties_(responses);
    const result = createNotionPage_(properties);
    detail = result.id || 'created';
  } catch (err) {
    status = 'error';
    detail = err.message;
    Logger.log('onFormSubmit error: ' + err.message);
  }

  writeLog_(timestamp, status, detail);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 폼 응답 파싱
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 이벤트 객체에서 { 항목제목: 응답값 } 맵 반환
 */
function getFormResponses_(e) {
  const itemResponses = e.response.getItemResponses();
  const map = {};
  itemResponses.forEach(function (ir) {
    map[ir.getItem().getTitle()] = ir.getResponse();
  });
  return map;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Notion 프로퍼티 빌더
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 폼 응답 맵 → Notion properties 객체 변환
 */
function buildNotionProperties_(responses) {
  const props = {};

  for (const [formField, value] of Object.entries(responses)) {
    const mapping = CONFIG.FIELD_MAP[formField];

    if (mapping) {
      props[mapping.property] = convertValue_(value, mapping.type);
    } else if (CONFIG.AUTO_MAP_UNMAPPED) {
      props[formField] = convertValue_(String(value), 'rich_text');
    }
  }

  return props;
}

/**
 * 값을 Notion 프로퍼티 형식으로 변환
 */
function convertValue_(value, type) {
  switch (type) {
    case 'title':
      return { title: [{ text: { content: String(value || '') } }] };

    case 'rich_text':
      return { rich_text: [{ text: { content: String(value || '') } }] };

    case 'select':
      return value ? { select: { name: String(value) } } : { select: null };

    case 'multi_select': {
      const items = String(value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      return { multi_select: items.map(name => ({ name })) };
    }

    case 'date':
      return value ? { date: { start: formatDate_(value) } } : { date: null };

    case 'number': {
      const num = Number(value);
      return { number: isNaN(num) ? null : num };
    }

    case 'checkbox':
      return { checkbox: toBoolean_(value) };

    case 'url':
      return value ? { url: String(value) } : { url: null };

    default:
      return { rich_text: [{ text: { content: String(value || '') } }] };
  }
}

/**
 * 날짜 문자열을 ISO 8601 형식으로 변환
 */
function formatDate_(value) {
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

/**
 * 다양한 truthy 표현을 boolean으로 변환
 */
function toBoolean_(value) {
  if (typeof value === 'boolean') return value;
  const s = String(value).trim().toLowerCase();
  return ['true', 'yes', '예', '동의', '1', 'o', '네'].includes(s);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Notion API 호출
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Notion pages.create 호출 (재시도 포함)
 */
function createNotionPage_(properties) {
  const payload = {
    parent: { database_id: CONFIG.DATABASE_ID },
    properties: properties,
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'Authorization': 'Bearer ' + CONFIG.NOTION_API_KEY,
      'Notion-Version': CONFIG.NOTION_API_VERSION,
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  let lastError;

  for (let attempt = 0; attempt < CONFIG.MAX_RETRIES; attempt++) {
    const response = UrlFetchApp.fetch('https://api.notion.com/v1/pages', options);
    const code = response.getResponseCode();

    if (code === 200) {
      return JSON.parse(response.getContentText());
    }

    if (code === 429) {
      // Rate limit — 지수 백오프 후 재시도
      const delay = CONFIG.RETRY_DELAY_MS * Math.pow(2, attempt);
      Logger.log('Rate limited (429). Retrying in ' + delay + 'ms (attempt ' + (attempt + 1) + ')');
      Utilities.sleep(delay);
      lastError = 'Rate limit (429)';
      continue;
    }

    // 그 외 에러는 즉시 throw
    const body = response.getContentText();
    throw new Error('Notion API ' + code + ': ' + body);
  }

  throw new Error('Max retries exceeded. Last: ' + lastError);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 로그 시트
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 동기화 결과를 로그 시트에 기록
 */
function writeLog_(timestamp, status, detail) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(CONFIG.LOG_SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(CONFIG.LOG_SHEET_NAME);
      sheet.appendRow(['Timestamp', 'Status', 'Detail']);
      sheet.getRange('1:1').setFontWeight('bold');
    }

    sheet.appendRow([timestamp, status, detail]);
  } catch (logErr) {
    Logger.log('writeLog_ error: ' + logErr.message);
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 유틸리티
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 수동 테스트용 — 스크립트 에디터에서 실행
 */
function testCreatePage() {
  const testData = {
    '이름': '홍길동',
    '이메일': 'hong@example.com',
    '문의 유형': 'CS 문의',
    '태그': '결제, 환불',
    '문의 날짜': '2026-02-17',
    '수량': '3',
    '약관 동의': '동의',
    '웹사이트': 'https://example.com',
  };

  const properties = buildNotionProperties_(testData);
  Logger.log(JSON.stringify(properties, null, 2));

  // 실제 API 호출을 원하면 아래 주석 해제
  // const result = createNotionPage_(properties);
  // Logger.log(result);
}
