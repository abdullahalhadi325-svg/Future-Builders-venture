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
 */

var NOTIFY_EMAIL = 'abdullahalhadidev@gmail.com';

var FORMS = {
  base: {
    sheet: 'Base',
    label: 'Join the base',
    required: ['name', 'whatsapp', 'who'],
    fields: ['name', 'whatsapp', 'email', 'who', 'biggestProblem', 'testInvite'],
  },
  client: {
    sheet: 'Client work',
    label: 'Client work inquiry',
    required: ['name', 'businessName', 'whatsapp', 'workNeeded', 'businessType', 'budgetRange'],
    fields: ['name', 'businessName', 'whatsapp', 'email', 'workNeeded', 'businessType', 'budgetRange', 'timeline', 'link'],
  },
  partner: {
    sheet: 'Founding partner',
    label: 'Founding partner application',
    required: ['name', 'whatsapp', 'email', 'area', 'dailyTime', 'currentWork', 'whyFbvs', 'termsAccepted'],
    fields: ['name', 'whatsapp', 'email', 'area', 'dailyTime', 'currentWork', 'workLink', 'whyFbvs', 'termsAccepted'],
  },
};

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var form = FORMS[payload.formType];
    if (!form) return json_({ ok: false, error: 'Unknown form type.' });

    var answers = payload.answers || {};
    // Honeypot: real visitors never fill this hidden field.
    if (answers.company) return json_({ ok: true });

    for (var i = 0; i < form.required.length; i++) {
      var key = form.required[i];
      var value = answers[key];
      if (value === undefined || value === null || String(value).trim() === '' || value === false) {
        return json_({ ok: false, error: 'Missing required field: ' + key });
      }
    }

    var sheet = getSheet_(form);
    var row = [new Date()];
    var lines = [];
    form.fields.forEach(function (field) {
      var v = answers[field];
      var text = v === undefined || v === null ? '' : String(v);
      row.push(text);
      lines.push(field + ': ' + text);
    });
    sheet.appendRow(row);

    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: '[FBVS] ' + form.label + ' — ' + (answers.name || 'New submission'),
      body: lines.join('\n') + '\n\nSaved to sheet tab: ' + form.sheet,
    });

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ ok: true, service: 'FBVS form endpoint' });
}

function getSheet_(form) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(form.sheet);
  if (!sheet) {
    sheet = ss.insertSheet(form.sheet);
    sheet.appendRow(['submittedAt'].concat(form.fields));
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
