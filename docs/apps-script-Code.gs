/**
 * Sariam Praner Spandan — Nature Study Camp 2027 registration backend
 *
 * SETUP / UPDATE:
 * 1. Open your Google Sheet -> Extensions > Apps Script.
 * 2. Paste this file into Code.gs.
 * 3. Set SPREADSHEET_ID below to the ID from the Sheet URL.
 * 4. Run setup() once from the toolbar and approve Google Sheets + Drive permissions.
 * 5. Deploy > Manage deployments > Edit (pencil icon) > Version: New version > Deploy
 *    (or Deploy > New deployment > Web app: Execute as Me, Who has access: Anyone).
 * 6. Keep the /exec URL configured in the website's VITE_SCRIPT_URL / CampRegistration.jsx.
 *
 * Do not publish this script's editor URL or the spreadsheet publicly.
 */

const CONFIG = {
  SPREADSHEET_ID: 'PASTE_GOOGLE_SHEET_ID_HERE',
  SHEET_NAME: 'Registrations',
  SCREENSHOT_FOLDER_ID: '', // Optional: paste a Drive folder ID; leave empty to auto-create "Nature Study Camp 2027 - Payment Screenshots"
  SCREENSHOT_FOLDER_NAME: 'Nature Study Camp 2027 - Payment Screenshots',
  CAMP_DATE: '2027-01-11 to 2027-01-13',
  REGISTRATION_DEADLINE: '2026-12-31',
  SOFT_TARGET: 50,
  MAX_CAPACITY: 60,
  TOTAL_FEE_INR: 1500,
  ADVANCE_FEE_INR: 500,
  TIMEZONE: 'Asia/Kolkata'
};

const HEADERS = [
  'Timestamp', 'Registration ID', 'Status',
  'Student Name', 'Date of Birth', 'Age', 'Class', 'School',
  'Gender', 'Food Preference', 'Blood Group (optional)', 'Residential Address',
  'Guardian Name', 'Relationship',
  'Guardian Mobile', 'Alternate Mobile', 'Email (optional)',
  'Medical Conditions / Allergies', 'Medicines / Notes',
  'Emergency Contact Name', 'Emergency Contact Mobile',
  'Payment Mode', 'Amount Paid (INR)', 'Transaction / UTR ID', 'Payment Screenshot URL',
  'Consent Accepted', 'Consent Text Version'
];

function setup() {
  if (!CONFIG.SPREADSHEET_ID || CONFIG.SPREADSHEET_ID.indexOf('PASTE_') === 0) {
    throw new Error('Set CONFIG.SPREADSHEET_ID before running setup().');
  }
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  // Ensure Drive folder exists and Drive permissions are authorized during setup().
  getOrCreateScreenshotFolder_();
  return 'Setup complete';
}

function doGet(e) {
  const callback = (e && e.parameter && e.parameter.callback) || '';
  const data = getPublicStatus_();
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let requestId = '';
  try {
    const rawBody = (e && e.postData && e.postData.contents) ||
      (e && e.parameter && e.parameter.payload) ||
      '{}';
    const payload = JSON.parse(rawBody);
    requestId = String(payload.requestId || '');
    const result = register_(payload);
    return jsonResponse_({ requestId: requestId, ok: true, result: result });
  } catch (err) {
    return jsonResponse_({
      requestId: requestId,
      ok: false,
      error: safeMessage_(err)
    });
  }
}

function register_(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    validate_(p);
    const now = new Date();
    const today = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd');
    if (today > CONFIG.REGISTRATION_DEADLINE) {
      throw new Error('Registration deadline has passed.');
    }

    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID)
      .getSheetByName(CONFIG.SHEET_NAME);
    if (!sheet) throw new Error('Registration sheet is not initialized. Contact the organizers.');

    const rows = sheet.getDataRange().getValues();
    const headerRow = rows[0] || [];
    const colIndex = {};
    headerRow.forEach(function (h, idx) { colIndex[String(h).trim()] = idx; });

    const nameIdx = colIndex['Student Name'] !== undefined ? colIndex['Student Name'] : 3;
    const dobIdx = colIndex['Date of Birth'] !== undefined ? colIndex['Date of Birth'] : 4;
    const phoneIdx = colIndex['Guardian Mobile'] !== undefined ? colIndex['Guardian Mobile'] : 14;
    const statusIdx = colIndex['Status'] !== undefined ? colIndex['Status'] : 2;

    const normalizedPhone = digits_(p.guardianMobile);
    const normalizedName = normalize_(p.studentName);
    const dob = String(p.dob || '');

    // Prevent the same student from being registered twice by the same guardian number.
    for (let i = 1; i < rows.length; i++) {
      const existingPhone = digits_(rows[i][phoneIdx]);
      const existingName = normalize_(rows[i][nameIdx]);
      const existingDob = formatCellDate_(rows[i][dobIdx]);
      if (existingPhone === normalizedPhone && existingName === normalizedName && existingDob === dob) {
        throw new Error('This student appears to be already registered with this guardian mobile number.');
      }
    }

    const activeEntries = rows.slice(1).filter(function (r) {
      return ['Confirmed', 'Waitlist review'].indexOf(String(r[statusIdx])) !== -1;
    }).length;
    if (activeEntries >= CONFIG.MAX_CAPACITY) {
      throw new Error('All 60 online registration places are currently filled. Please contact the organizers about a waiting list.');
    }

    const status = activeEntries >= CONFIG.SOFT_TARGET ? 'Waitlist review' : 'Confirmed';
    const registrationId = makeRegistrationId_(now, sheet.getLastRow());
    const age = computeAge_(dob, now);

    let screenshotUrl = '';
    if (p.paymentScreenshot && p.paymentScreenshot.base64) {
      screenshotUrl = saveScreenshot_(p.paymentScreenshot, registrationId, p.studentName);
    }

    const row = [
      now, registrationId, status,
      clean_(p.studentName), clean_(p.dob), age, clean_(p.studentClass), clean_(p.school),
      clean_(p.gender), clean_(p.foodPreference), clean_(p.bloodGroup), clean_(p.address),
      clean_(p.guardianName), clean_(p.relationship),
      clean_(p.guardianMobile), clean_(p.alternateMobile), clean_(p.email),
      clean_(p.medical), clean_(p.medicines),
      clean_(p.emergencyName), clean_(p.emergencyMobile),
      clean_(p.paymentMode), clean_(p.amountPaid), clean_(p.transactionId), screenshotUrl,
      'Yes', 'Guardian consent v2 (2-night stay)'
    ];
    sheet.appendRow(row);

    return {
      registrationId: registrationId,
      status: status,
      screenshotUrl: screenshotUrl,
      message: status === 'Confirmed'
        ? 'Registration and payment confirmation received. The organizers will verify your payment and confirm camp arrangements.'
        : 'Your details have been received after the initial target of 50. The organizers will verify your payment and contact you to confirm availability.'
    };
  } finally {
    lock.releaseLock();
  }
}

function validate_(p) {
  const required = [
    ['studentName', 'Student name'],
    ['dob', 'Date of birth'],
    ['studentClass', 'Class'],
    ['school', 'School'],
    ['gender', 'Gender'],
    ['foodPreference', 'Food preference'],
    ['address', 'Residential address'],
    ['guardianName', 'Guardian name'],
    ['relationship', 'Relationship'],
    ['guardianMobile', 'Guardian mobile'],
    ['emergencyName', 'Emergency contact name'],
    ['emergencyMobile', 'Emergency contact mobile'],
    ['paymentMode', 'Payment method'],
    ['amountPaid', 'Amount paid']
  ];
  required.forEach(function (item) {
    const key = item[0];
    const label = item[1];
    if (!p[key] || !String(p[key]).trim()) throw new Error(label + ' is required.');
  });
  if (!/^[6-9]\d{9}$/.test(digits_(p.guardianMobile))) {
    throw new Error('Enter a valid 10-digit Indian guardian mobile number.');
  }
  if (!/^[6-9]\d{9}$/.test(digits_(p.emergencyMobile))) {
    throw new Error('Enter a valid 10-digit Indian emergency contact number.');
  }
  if (p.alternateMobile && !/^[6-9]\d{9}$/.test(digits_(p.alternateMobile))) {
    throw new Error('Enter a valid 10-digit alternate mobile number.');
  }
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(p.email))) {
    throw new Error('Enter a valid email address.');
  }
  if (['VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'].indexOf(String(p.studentClass)) === -1) {
    throw new Error('The camp is open to students of Classes VI to XII.');
  }
  if (['Female', 'Male'].indexOf(String(p.gender)) === -1) {
    throw new Error('Please select Male or Female for gender.');
  }
  if (['Veg', 'Non-Veg'].indexOf(String(p.foodPreference)) === -1) {
    throw new Error('Please select a valid food preference (Veg or Non-Veg).');
  }
  const amount = Number(p.amountPaid);
  if (!amount || amount < 500) {
    throw new Error('Minimum advance registration payment is ₹500.');
  }
  if (String(p.paymentMode) !== 'Cash to Organizer') {
    if (!p.transactionId || !String(p.transactionId).trim()) {
      throw new Error('Transaction / UTR reference number is required for online payment.');
    }
    if (!p.paymentScreenshot || !p.paymentScreenshot.base64) {
      throw new Error('Please upload your payment confirmation screenshot.');
    }
  }
  if (p.consent !== true) throw new Error('Guardian consent is required.');
  if (String(p.website || '').trim()) throw new Error('Invalid submission.');
  if (String(p.dob) >= Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd')) {
    throw new Error('Enter a valid date of birth.');
  }
}

function saveScreenshot_(fileObj, registrationId, studentName) {
  const mime = String(fileObj.mimeType || 'image/jpeg');
  if (['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].indexOf(mime.toLowerCase()) === -1) {
    throw new Error('Payment screenshot must be a JPG, PNG, or WebP image.');
  }
  const bytes = Utilities.base64Decode(String(fileObj.base64));
  if (bytes.length > 4 * 1024 * 1024) {
    throw new Error('Payment screenshot file is too large (max 4 MB).');
  }
  const ext = mime.indexOf('png') !== -1 ? 'png' : (mime.indexOf('webp') !== -1 ? 'webp' : 'jpg');
  const safeStudent = String(studentName || 'student').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  const fileName = registrationId + '_' + safeStudent + '_payment.' + ext;
  const blob = Utilities.newBlob(bytes, mime, fileName);
  const folder = getOrCreateScreenshotFolder_();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function getOrCreateScreenshotFolder_() {
  if (CONFIG.SCREENSHOT_FOLDER_ID) {
    return DriveApp.getFolderById(CONFIG.SCREENSHOT_FOLDER_ID);
  }
  const folders = DriveApp.getFoldersByName(CONFIG.SCREENSHOT_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(CONFIG.SCREENSHOT_FOLDER_NAME);
}

function getPublicStatus_() {
  const today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  let confirmed = 0;
  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEET_NAME);
    if (sheet && sheet.getLastRow() > 1) {
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const statusCol = headers.indexOf('Status') !== -1 ? headers.indexOf('Status') + 1 : 3;
      const statuses = sheet.getRange(2, statusCol, sheet.getLastRow() - 1, 1).getValues();
      confirmed = statuses.filter(function (r) { return String(r[0]) === 'Confirmed'; }).length;
    }
  } catch (e) {}
  return {
    open: today <= CONFIG.REGISTRATION_DEADLINE && confirmed < CONFIG.MAX_CAPACITY,
    confirmed: confirmed,
    softTarget: CONFIG.SOFT_TARGET,
    maxCapacity: CONFIG.MAX_CAPACITY,
    deadline: CONFIG.REGISTRATION_DEADLINE,
    campDate: CONFIG.CAMP_DATE
  };
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function makeRegistrationId_(date, rowNumber) {
  const stamp = Utilities.formatDate(date, CONFIG.TIMEZONE, 'yyMMdd-HHmmss');
  return 'SPS-NS-' + stamp + '-' + String(rowNumber).padStart(3, '0');
}

function computeAge_(dobStr, refDate) {
  if (!dobStr) return '';
  const parts = String(dobStr).split('-');
  if (parts.length !== 3) return '';
  const birthYear = Number(parts[0]);
  const birthMonth = Number(parts[1]) - 1;
  const birthDay = Number(parts[2]);
  let age = refDate.getFullYear() - birthYear;
  const mDiff = refDate.getMonth() - birthMonth;
  if (mDiff < 0 || (mDiff === 0 && refDate.getDate() < birthDay)) {
    age--;
  }
  return age >= 0 ? age : '';
}

function formatCellDate_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val || '');
}

function digits_(v) { return String(v || '').replace(/\D/g, ''); }
function normalize_(v) { return String(v || '').trim().toLowerCase().replace(/\s+/g, ' '); }
function clean_(v) { return String(v || '').trim().replace(/[<>]/g, ''); }
function safeMessage_(err) {
  const message = String((err && err.message) || 'Something went wrong. Please try again.');
  return message.slice(0, 240);
}
