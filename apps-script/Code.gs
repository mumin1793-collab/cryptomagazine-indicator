/**
 * 크립토매거진 무료 상담 신청 → Google Sheets 자동 기록
 *
 * [설치 방법]
 * 1. 상담 신청을 기록할 Google 스프레드시트를 엽니다.
 * 2. 메뉴에서 확장 프로그램 > Apps Script 를 클릭합니다.
 * 3. 기본 코드를 지우고 이 파일 전체를 붙여넣은 뒤 저장합니다.
 * 4. 오른쪽 위 [배포] > [새 배포] > 유형 선택(톱니) > [웹 앱]
 *    - 설명: 무료 상담 신청 접수
 *    - 실행 계정: 나
 *    - 다음 사용자로 실행: 모든 사용자(Anyone)
 * 5. [배포] → 권한 검토/허용 → 표시되는 웹 앱 URL을 복사합니다.
 * 6. script.js 상단 APPLY_ENDPOINT 에 그 URL을 붙여넣습니다.
 *
 * 첫 신청이 들어오면 "상담신청" 탭이 자동으로 만들어지고
 * 헤더, 날짜 서식, 컬럼 폭, 처리 상태 드롭다운까지 자동으로 정리됩니다.
 */

const SHEET_NAME = '상담신청';
const TIMEZONE = 'Asia/Seoul';
const HEADERS = ['접수일시', '이름', '연락처', '궁금한 점', '유입 경로', '개인정보 동의', '처리 상태'];
const STATUS_OPTIONS = ['연락 대기', '연락 완료', '상담 완료', '부재', '보류'];

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw) return respond_({ ok: false, error: 'empty' });
    const data = JSON.parse(raw);

    if (data.website) return respond_({ ok: true });

    const name = clean_(data.name, 20);
    const phone = clean_(data.phone, 20);
    const message = clean_(data.message, 300);
    const source = clean_(data.source, 250);

    if (name.length < 2 || !/^01[016789]-\d{3,4}-\d{4}$/.test(phone)) {
      return respond_({ ok: false, error: 'invalid' });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getSheet_();
      const target = sheet.getLastRow() + 1;
      const range = sheet.getRange(target, 1, 1, HEADERS.length);
      range.setNumberFormats([['yyyy-mm-dd hh:mm:ss', '@', '@', '@', '@', '@', '@']]);
      range.setValues([[new Date(), name, phone, message, source, '동의', '']]);
      range.setVerticalAlignment('middle');
    } finally {
      lock.releaseLock();
    }
    return respond_({ ok: true });
  } catch (err) {
    return respond_({ ok: false, error: 'server' });
  }
}

function doGet() {
  return respond_({ ok: true, service: 'cryptomagazine-apply' });
}

function clean_(value, maxLength) {
  return String(value == null ? '' : value).trim().slice(0, maxLength);
}

function respond_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) formatSheet_(sheet);
  return sheet;
}

function formatSheet_(sheet) {
  const ss = sheet.getParent();
  ss.setSpreadsheetTimeZone(TIMEZONE);
  sheet.clear();

  const lastCol = HEADERS.length;
  const maxRows = sheet.getMaxRows();

  const header = sheet.getRange(1, 1, 1, lastCol);
  header.setValues([HEADERS]);
  header.setBackground('#123d2c');
  header.setFontColor('#ffffff');
  header.setFontWeight('bold');
  header.setFontSize(11);
  header.setHorizontalAlignment('center');
  header.setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);
  sheet.setFrozenRows(1);

  sheet.setColumnWidth(1, 170);
  sheet.setColumnWidth(2, 110);
  sheet.setColumnWidth(3, 150);
  sheet.setColumnWidth(4, 420);
  sheet.setColumnWidth(5, 240);
  sheet.setColumnWidth(6, 110);
  sheet.setColumnWidth(7, 120);

  const dataRows = Math.max(maxRows - 1, 1);
  sheet.getRange(2, 1, dataRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss').setHorizontalAlignment('center');
  sheet.getRange(2, 2, dataRows, lastCol - 1).setNumberFormat('@');
  sheet.getRange(2, 2, dataRows, 2).setHorizontalAlignment('center');
  sheet.getRange(2, 6, dataRows, 2).setHorizontalAlignment('center');
  sheet.getRange(2, 4, dataRows, 1).setWrap(true);
  sheet.getRange(2, 5, dataRows, 1).setWrap(true);

  try {
    sheet.getRange(1, 1, maxRows, lastCol)
      .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREEN, true, false);
  } catch (err) {}

  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUS_OPTIONS, true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, 7, dataRows, 1).setDataValidation(rule);
}
