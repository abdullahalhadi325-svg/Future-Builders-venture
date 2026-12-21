/**
 * FBVS website form endpoint — Google Apps Script Web App.
 *
 * Deploy under abdullahalhadidev@gmail.com:
 *   Extensions > Apps Script (from the response Sheet) > paste this file >
 *   Deploy > New deployment > Web app > Execute as: Me >
 *   Who has access: Anyone > Deploy. Copy the /exec URL into the website
 *   CMS (Site & Links > Apps Script form endpoint).
 *
 * The website POSTs JSON as text/plain (avoids CORS preflight):
 *   { formType: 'base' | 'client' | 'partner', answers: { ... } }
 * Each submission is appended to its own sheet tab and emailed to NOTIFY_EMAIL.
 * The website shows success only when this returns { ok: true }, which
 * happens only after the row is saved (email failure does not undo it).
 */

var NOTIFY_EMAIL = 'abdullahalhadidev@gmail.com';
var SHEET_ID = '1TY44MINKnUCNFn_bBi5bwB1MuNDEasxWd_WMXr8rSQg';
var MAX_VALUE_CHARS = 2000;

var FORMS = {
  base: {
    sheet: 'Base',
    label: 'Join the base',
    // name + who, and at least one of whatsapp/email (checked below).
    required: ['name', 'who'],
    fields: ['name', 'whatsapp', 'email', 'who', 'biggestProblem', 'testInvite'],
  },
  client: {
    sheet: 'Client Work',
    label: 'Client work inquiry',
    required: ['name', 'businessName', 'whatsapp', 'workNeeded', 'businessType', 'budgetRange'],
    fields: ['name', 'businessName', 'whatsapp', 'email', 'workNeeded', 'businessType', 'budgetRange', 'timeline', 'link'],
  },
  partner: {
    sheet: 'Founding Partner',
    label: 'Founding partner application',
    required: ['name', 'whatsapp', 'email', 'area', 'dailyTime', 'currentWork', 'whyFbvs'],
    fields: ['name', 'whatsapp', 'email', 'area', 'dailyTime', 'currentWork', 'workLink', 'whyFbvs', 'termsAccepted'],
  },
};

// Whitelists for the select fields. Values must match DoorForms.tsx
// option values exactly. (dailyTime and businessType are free text in
// DoorForms, and there is no testWillingness field, so nothing to
// whitelist for those.)
var ENUMS = {
  who: ['business-owner', 'seller', 'founder', 'student', 'job', 'other'],
  budgetRange: ['small', 'medium', 'large', 'discuss'],
  area: ['growth-sales', 'development', 'design-content', 'operations', 'other'],
};

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var form = FORMS[payload.formType];
    if (!form) return json_({ ok: false, error: 'Unknown form type.' });

    var answers = payload.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return json_({ ok: false, error: 'Missing answers.' });
    }
    // Honeypot: real visitors never fill this hidden field.
    if (answers.company) return json_({ ok: true });

    for (var i = 0; i < form.required.length; i++) {
      var key = form.required[i];
      var value = answers[key];
      if (value === undefined || value === null || String(value).trim() === '') {
        return json_({ ok: false, error: 'Missing required field: ' + key });
      }
    }

    if (payload.formType === 'base') {
      var whatsapp = String(answers.whatsapp || '').trim();
      var email = String(answers.email || '').trim();
      if (!whatsapp && !email) {
        return json_({ ok: false, error: 'Missing required field: whatsapp or email' });
      }
    }

    if (payload.formType === 'partner' && answers.termsAccepted !== true) {
      return json_({ ok: false, error: 'Terms must be accepted.' });
    }

    for (var enumKey in ENUMS) {
      if (form.fields.indexOf(enumKey) === -1) continue;
      var enumValue = answers[enumKey];
      if (enumValue === undefined || enumValue === null || String(enumValue).trim() === '') continue;
      if (ENUMS[enumKey].indexOf(String(enumValue).trim()) === -1) {
        return json_({ ok: false, error: 'Invalid value for: ' + enumKey });
      }
    }

    var row = [new Date()];
    var lines = [];
    form.fields.forEach(function (field) {
      var v = answers[field];
      if (typeof v === 'boolean') {
        row.push(v);
        lines.push(field + ': ' + v);
      } else {
        var text = v === undefined || v === null ? '' : String(v).trim();
        if (text.length > MAX_VALUE_CHARS) text = text.slice(0, MAX_VALUE_CHARS);
        row.push(sheetSafe_(text));
        lines.push(field + ': ' + text);
      }
    });

    // Serialize appends so simultaneous submissions cannot interleave
    // or race the header row.
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      var sheet = getSheet_(form);
      sheet.appendRow(row);
    } finally {
      lock.releaseLock();
    }

    // The row is saved, so the submission counts even if mail fails.
    var mailSent = true;
    try {
      var mail = {
        to: NOTIFY_EMAIL,
        subject: subject_('[FBVS] ' + form.label + ' — ' + (answers.name || 'New submission')),
        body: lines.join('\n') + '\n\nSaved to sheet tab: ' + form.sheet,
      };
      var replyTo = String(answers.email || '').trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo)) mail.replyTo = replyTo;
      MailApp.sendEmail(mail);
    } catch (mailErr) {
      mailSent = false;
    }

    return json_({ ok: true, mailSent: mailSent });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ ok: true, service: 'FBVS form endpoint' });
}

function getSheet_(form) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(form.sheet);
  if (!sheet) sheet = ss.insertSheet(form.sheet);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['submittedAt'].concat(form.fields));
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Neutralize Sheets formula injection: a leading apostrophe forces
// text interpretation for values starting with = + - @.
function sheetSafe_(text) {
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

// One line, bounded length: submitter names cannot inject headers.
function subject_(text) {
  return String(text).replace(/[\r\n]+/g, ' ').slice(0, 150);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
