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
    fields: ['name', 'whatsapp', 'email', 'who', 'whoOther', 'monthlyOrders', 'problemCategory', 'problemCategoryOther', 'biggestProblem', 'preferredContact', 'testInvite'],
  },
  client: {
    sheet: 'Client Work',
    label: 'Client work inquiry',
    required: ['name', 'businessName', 'whatsapp', 'workNeeded', 'businessType', 'budgetRange'],
    fields: ['name', 'businessName', 'whatsapp', 'email', 'workNeeded', 'workNeededOther', 'workDetails', 'businessType', 'businessTypeOther', 'budgetRange', 'timeline', 'hasWebsite', 'link'],
  },
  partner: {
    sheet: 'Founding Partner',
    label: 'Founding partner application',
    required: ['name', 'whatsapp', 'email', 'area', 'dailyTime', 'currentWork', 'whyFbvs'],
    fields: ['name', 'whatsapp', 'email', 'area', 'areaOther', 'dailyTime', 'experience', 'currentWork', 'workLink', 'whyFbvs', 'termsAccepted'],
  },
};

// Whitelists for the select/radio fields. Values must match DoorForms.tsx option values exactly.
var ENUMS = {
  who: ['business-owner', 'seller', 'founder', 'student', 'job', 'other'],
  monthlyOrders: ['not-started', '1-50', '51-200', '201-1000', '1000-plus'],
  problemCategory: ['order-confirm', 'delivery-return', 'customer-reply', 'accounts-commission', 'website-tool', 'other'],
  preferredContact: ['whatsapp', 'email', 'call'],
  workNeeded: ['website', 'online-shop', 'automation-tool', 'landing-page', 'other'],
  businessType: ['f-commerce', 'ecommerce', 'retail-shop', 'restaurant', 'agency-service', 'other'],
  budgetRange: ['small', 'medium', 'large', 'discuss'],
  timeline: ['asap', '1-month', '2-3-months', 'discuss'],
  hasWebsite: ['yes', 'no'],
  area: ['growth-sales', 'development', 'design-content', 'operations', 'other'],
  dailyTime: ['30-min', '1-hour', '2-hours', '3-plus-hours'],
  experience: ['new', 'some', 'experienced'],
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
  whoOther: 'তিনি কে (অন্যান্য)', monthlyOrders: 'মাসে order',
  problemCategory: 'মূল সমস্যা কোন দিকে', problemCategoryOther: 'সমস্যা (অন্যান্য)',
  biggestProblem: 'সবচেয়ে বড় সমস্যা', preferredContact: 'যোগাযোগের মাধ্যম',
  testInvite: 'Test-এ আগে ডাকবেন',
  businessName: 'ব্যবসা', workNeeded: 'কী কাজ', workNeededOther: 'কাজ (অন্যান্য)',
  workDetails: 'কাজের বিস্তারিত', businessType: 'ব্যবসার ধরন',
  businessTypeOther: 'ব্যবসার ধরন (অন্যান্য)', budgetRange: 'বাজেট',
  timeline: 'কত দিনে লাগবে', hasWebsite: 'Website আছে কিনা', link: 'Link',
  area: 'কোন দিকে', areaOther: 'দিক (অন্যান্য)', dailyTime: 'প্রতিদিন সময়',
  experience: 'অভিজ্ঞতা', currentWork: 'এখন কী করেন',
  workLink: 'কাজের link', whyFbvs: 'কেন FBVS', termsAccepted: 'শর্ত মেনেছেন',
};

var ENUM_LABELS = {
  who: {
    'business-owner': 'Business owner', seller: 'Seller / F-commerce',
    founder: 'Startup founder', student: 'Student', job: 'Job holder',
    other: 'অন্যান্য',
  },
  budgetRange: {
    small: 'ছোট কাজ', medium: 'মাঝারি কাজ', large: 'বড় কাজ',
    discuss: 'আলোচনা করে ঠিক করব',
  },
  area: {
    'growth-sales': 'Growth / Sales', development: 'Development',
    'design-content': 'Design / Content', operations: 'Operations',
    other: 'অন্যান্য',
  },
  monthlyOrders: {
    'not-started': 'এখনো শুরু করেননি', '1-50': 'মাসে ১–৫০',
    '51-200': 'মাসে ৫১–২০০', '201-1000': 'মাসে ২০১–১০০০',
    '1000-plus': 'মাসে ১০০০+',
  },
  problemCategory: {
    'order-confirm': 'Order confirm / fake order',
    'delivery-return': 'Delivery / return',
    'customer-reply': 'Customer reply', 'accounts-commission': 'হিসাব / commission',
    'website-tool': 'Website / tool', other: 'অন্যান্য',
  },
  preferredContact: { whatsapp: 'WhatsApp', email: 'Email', call: 'Phone call' },
  workNeeded: {
    website: 'Website', 'online-shop': 'Online shop',
    'automation-tool': 'Automation / tool', 'landing-page': 'Landing page',
    other: 'অন্যান্য',
  },
  businessType: {
    'f-commerce': 'F-commerce / Facebook page', ecommerce: 'E-commerce',
    'retail-shop': 'দোকান / retail', restaurant: 'Restaurant',
    'agency-service': 'Agency / service', other: 'অন্যান্য',
  },
  timeline: {
    asap: 'যত তাড়াতাড়ি সম্ভব', '1-month': '১ মাসের মধ্যে',
    '2-3-months': '২–৩ মাস', discuss: 'আলোচনা করে ঠিক করবেন',
  },
  hasWebsite: { yes: 'আছে', no: 'নেই' },
  dailyTime: {
    '30-min': '৩০ মিনিট', '1-hour': '১ ঘণ্টা', '2-hours': '২ ঘণ্টা',
    '3-plus-hours': '৩+ ঘণ্টা',
  },
  experience: { new: 'একদম নতুন', some: 'কিছু কাজ করেছেন', experienced: 'অভিজ্ঞ' },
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

function labelWithOther_(field, answers) {
  if (answers[field] === 'other' && answers[field + 'Other']) {
    return clean_(answers[field + 'Other'], 60);
  }
  return displayValue_(field, answers[field]);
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
    subject = '[FBVS Partner] ' + person + ' — ' + labelWithOther_('area', answers);
  }

  // One-line inbox preview summary.
  var summaryParts = [person];
  if (formType === 'base') {
    summaryParts.push(labelWithOther_('who', answers));
    if (answers.whatsapp) summaryParts.push('WhatsApp ' + clean_(answers.whatsapp, 30));
    if (answers.problemCategory) summaryParts.push('সমস্যা: ' + labelWithOther_('problemCategory', answers));
    else if (answers.biggestProblem) summaryParts.push('সমস্যা: ' + clean_(answers.biggestProblem, 90));
  } else if (formType === 'client') {
    if (answers.businessName) summaryParts.push(clean_(answers.businessName, 60));
    summaryParts.push(labelWithOther_('workNeeded', answers));
    if (answers.whatsapp) summaryParts.push('WhatsApp ' + clean_(answers.whatsapp, 30));
  } else {
    summaryParts.push(labelWithOther_('area', answers));
    if (answers.dailyTime) summaryParts.push('প্রতিদিন ' + displayValue_('dailyTime', answers.dailyTime));
    if (answers.whatsapp) summaryParts.push('WhatsApp ' + clean_(answers.whatsapp, 30));
  }
  var summary = summaryParts.filter(Boolean).join(' · ');

  var rows = form.fields
    .map(function (field) {
      return { label: FIELD_LABELS[field] || field, value: displayValue_(field, answers[field]) };
    })
    .filter(function (r) { return r.value !== '—'; });

  var replyTo = String(answers.email || '').trim();
  var hasReply = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo);
  var footer = (hasReply ? 'Reply চাপলেই উত্তর যাবে ' + replyTo + '-এ। ' : '') +
    'Data Sheet-এর "' + form.sheet + '" tab-এ জমা হয়েছে।';

  var body = summary + '\n\n' + form.label + ' — নতুন submission\n\n' +
    rows.map(function (r) { return r.label + ': ' + r.value; }).join('\n') +
    '\n\n' + footer;

  // Mobile-first single column: Gmail on phones must never cut this
  // half. No 2-column table, no nowrap, everything wraps.
  var htmlRows = rows.map(function (r) {
    return '<div style="box-sizing:border-box;max-width:100%;padding:12px 18px;' +
      'border-bottom:1px solid #e5e5e0;word-break:break-word;overflow-wrap:anywhere">' +
      '<div style="color:#6b7280;font-size:11px;font-weight:bold;letter-spacing:1px;' +
      'text-transform:uppercase;margin-bottom:4px">' + esc_(r.label) + '</div>' +
      '<div style="color:#18181b;font-size:15px;line-height:1.6;word-break:break-word;' +
      'overflow-wrap:anywhere">' + esc_(r.value).replace(/\n/g, '<br>') + '</div></div>';
  }).join('');

  var htmlBody =
    '<div style="box-sizing:border-box;max-width:100%;background:#f4f4f0;padding:16px 8px;' +
    'font-family:Arial,Helvetica,sans-serif">' +
    '<div style="box-sizing:border-box;max-width:560px;width:100%;margin:0 auto;background:#ffffff;' +
    'border:1px solid #e5e5e0;border-radius:16px;overflow:hidden">' +
    '<div style="box-sizing:border-box;max-width:100%;background:#0a0a0a;padding:20px 18px;' +
    'border-bottom:3px solid #c6ff00;word-break:break-word;overflow-wrap:anywhere">' +
    '<div style="color:#c6ff00;font-size:12px;font-weight:bold;letter-spacing:2px">FBVS ' +
    esc_(short.toUpperCase()) + '</div>' +
    '<div style="color:#f5f5f7;font-size:20px;font-weight:bold;margin-top:6px;' +
    'word-break:break-word;overflow-wrap:anywhere">' + esc_(person) + '</div>' +
    '<div style="color:#a1a1aa;font-size:13px;line-height:1.6;margin-top:4px;' +
    'word-break:break-word;overflow-wrap:anywhere">' + esc_(summary) + '</div></div>' +
    htmlRows +
    '<div style="box-sizing:border-box;max-width:100%;padding:16px 18px;color:#52525b;' +
    'font-size:13px;line-height:1.6;word-break:break-word;overflow-wrap:anywhere">' +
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
