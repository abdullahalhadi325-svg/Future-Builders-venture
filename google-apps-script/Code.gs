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
var OFFICIAL_EMAIL = 'fbventure.contact@gmail.com';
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
    form.fields.forEach(function (field) {
      var v = answers[field];
      if (typeof v === 'boolean') {
        row.push(v);
      } else {
        var text = v === undefined || v === null ? '' : String(v).trim();
        if (text.length > MAX_VALUE_CHARS) text = text.slice(0, MAX_VALUE_CHARS);
        row.push(sheetSafe_(text));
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
      MailApp.sendEmail(buildMail_(payload.formType, form, answers));
    } catch (mailErr) {
      mailSent = false;
    }

    return json_({ ok: true, mailSent: mailSent });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// ---- Email formatting -------------------------------------------------
// Inbox list must show WHO + WHICH form at a glance: sender display name
// is "<Person> · FBVS <Base|Client|Partner>", subject repeats it, and the
// first body line is a one-line summary for the preview snippet. Mail goes
// to the official inbox (cc dev), so Gmail shows the display name instead
// of "me" (which only appears in the sending account's own inbox).

var FORM_SHORT = { base: 'Base', client: 'Client', partner: 'Partner' };

var FIELD_LABELS = {
  name: 'নাম', whatsapp: 'WhatsApp', email: 'Email', who: 'তিনি কে',
  biggestProblem: 'সবচেয়ে বড় সমস্যা', testInvite: 'Test-এ আগে ডাকবেন',
  businessName: 'ব্যবসা', workNeeded: 'কী কাজ', businessType: 'ব্যবসার ধরন',
  budgetRange: 'বাজেট', timeline: 'সময়', link: 'Link',
  area: 'কোন দিকে', dailyTime: 'প্রতিদিন সময়', currentWork: 'এখন কী করেন',
  workLink: 'কাজের link', whyFbvs: 'কেন FBVS', termsAccepted: 'শর্ত মেনেছেন',
};

var ENUM_LABELS = {
  who: {
    'business-owner': 'Business owner', seller: 'Seller / F-commerce',
    founder: 'Startup founder', student: 'Student', job: 'Job holder',
    other: 'Other',
  },
  budgetRange: {
    small: 'ছোট কাজ', medium: 'মাঝারি কাজ', large: 'বড় কাজ',
    discuss: 'আলোচনা করে ঠিক করব',
  },
  area: {
    'growth-sales': 'Growth / Sales', development: 'Development',
    'design-content': 'Design / Content', operations: 'Operations',
    other: 'Other',
  },
};

function clean_(value, max) {
  var text = value === undefined || value === null ? '' : String(value).trim();
  text = text.replace(/[\r\n<>"']+/g, ' ').replace(/\s+/g, ' ').trim();
  return text.slice(0, max || 80);
}

function displayValue_(field, value) {
  if (typeof value === 'boolean') return value ? 'হ্যাঁ' : 'না';
  var text = value === undefined || value === null ? '' : String(value).trim();
  if (text.length > MAX_VALUE_CHARS) text = text.slice(0, MAX_VALUE_CHARS);
  if (ENUM_LABELS[field] && ENUM_LABELS[field][text]) return ENUM_LABELS[field][text];
  return text || '—';
}

function esc_(text) {
  return String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function buildMail_(formType, form, answers) {
  var person = clean_(answers.name, 60) || 'নতুন submission';
  var short = FORM_SHORT[formType] || 'Form';
  var subject;
  if (formType === 'base') {
    subject = '[FBVS Base] ' + person + ' — নতুন সদস্য';
  } else if (formType === 'client') {
    subject = '[FBVS Client] ' + (clean_(answers.businessName, 60) || person) + ' — কাজের অনুরোধ';
  } else {
    subject = '[FBVS Partner] ' + person + ' — ' + displayValue_('area', answers.area);
  }

  // One-line inbox preview summary.
  var summaryParts = [person];
  if (formType === 'base') {
    summaryParts.push(displayValue_('who', answers.who));
    if (answers.whatsapp) summaryParts.push('WhatsApp ' + clean_(answers.whatsapp, 30));
    if (answers.biggestProblem) summaryParts.push('সমস্যা: ' + clean_(answers.biggestProblem, 90));
  } else if (formType === 'client') {
    if (answers.businessName) summaryParts.push(clean_(answers.businessName, 60));
    summaryParts.push(clean_(answers.workNeeded, 60));
    if (answers.whatsapp) summaryParts.push('WhatsApp ' + clean_(answers.whatsapp, 30));
  } else {
    summaryParts.push(displayValue_('area', answers.area));
    if (answers.dailyTime) summaryParts.push('প্রতিদিন ' + clean_(answers.dailyTime, 40));
    if (answers.whatsapp) summaryParts.push('WhatsApp ' + clean_(answers.whatsapp, 30));
  }
  var summary = summaryParts.filter(Boolean).join(' · ');

  var rows = form.fields.map(function (field) {
    return { label: FIELD_LABELS[field] || field, value: displayValue_(field, answers[field]) };
  });

  var replyTo = String(answers.email || '').trim();
  var hasReply = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo);
  var footer = (hasReply ? 'Reply চাপলেই উত্তর যাবে ' + replyTo + '-এ। ' : '') +
    'Data Sheet-এর "' + form.sheet + '" tab-এ জমা হয়েছে।';

  var body = summary + '\n\n' + form.label + ' — নতুন submission\n\n' +
    rows.map(function (r) { return r.label + ': ' + r.value; }).join('\n') +
    '\n\n' + footer;

  var htmlRows = rows.map(function (r) {
    return '<tr>' +
      '<td style="padding:10px 14px;border-bottom:1px solid #232323;color:#9ca3af;' +
      'font-size:13px;white-space:nowrap;vertical-align:top">' + esc_(r.label) + '</td>' +
      '<td style="padding:10px 14px;border-bottom:1px solid #232323;color:#f5f5f7;' +
      'font-size:14px;line-height:1.55">' + esc_(r.value).replace(/\n/g, '<br>') + '</td></tr>';
  }).join('');

  var htmlBody =
    '<div style="background:#0a0a0a;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#111111;border:1px solid #232323;border-radius:16px;overflow:hidden">' +
    '<div style="background:#0a0a0a;padding:20px 22px;border-bottom:3px solid #c6ff00">' +
    '<div style="color:#c6ff00;font-size:12px;font-weight:bold;letter-spacing:2px">FBVS ' +
    esc_(short.toUpperCase()) + '</div>' +
    '<div style="color:#f5f5f7;font-size:20px;font-weight:bold;margin-top:6px">' +
    esc_(person) + '</div>' +
    '<div style="color:#9ca3af;font-size:13px;margin-top:4px">' + esc_(summary) + '</div></div>' +
    '<table style="width:100%;border-collapse:collapse">' + htmlRows + '</table>' +
    '<div style="padding:16px 22px;color:#9ca3af;font-size:13px;line-height:1.6">' +
    esc_(footer) + '</div></div></div>';

  var mail = {
    to: OFFICIAL_EMAIL,
    cc: NOTIFY_EMAIL,
    name: person + ' · FBVS ' + short,
    subject: subject_(subject),
    body: body,
    htmlBody: htmlBody,
  };
  if (hasReply) mail.replyTo = replyTo;
  return mail;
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
