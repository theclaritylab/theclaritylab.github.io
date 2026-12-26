/**
 * Clarity Lab — Waitlist Google Apps Script Web App
 *
 * Destination Workbook: The Clarity Lab (1nGwzK6dYPiDp4QmV6XYQWh5alwaZKLNFUURqSoGIWhg)
 * Destination Tab:      Waitlist
 *
 * Deployment settings:
 *   - Execute as: Me
 *   - Who has access: Anyone
 *
 * Behaviour:
 *   - Accepts application/x-www-form-urlencoded POST requests (CORS simple request, no preflight).
 *   - Silently drops honeypot spam (`website` field filled).
 *   - Escapes leading formula characters (=, +, -, @) to prevent spreadsheet formula injection.
 *   - Deduplicates by lowercase email: merges lanes (e.g. Relationship + Finance) and updates timestamp
 *     instead of creating duplicate rows.
 *   - Silent logging only (zero email calls, avoiding Gmail daily Apps Script quotas).
 */

var SPREADSHEET_ID = '1nGwzK6dYPiDp4QmV6XYQWh5alwaZKLNFUURqSoGIWhg';
var SHEET_NAME = 'Waitlist';
var HEADERS = [
  'Submitted At',
  'Email',
  'First Name',
  'Lane',
  'Source Page',
  'UTM Source',
  'UTM Medium',
  'UTM Campaign',
  'Updated At'
];
var VALID_LANES = { Relationship: true, Health: true, Finance: true, All: true };

function doGet() {
  return jsonOut({ ok: true, service: 'Clarity Lab Waitlist' });
}

function doPost(e) {
  var params = (e && e.parameter) ? e.parameter : {};

  // Honeypot spam trap: bots filling hidden `website` get a silent 200 without writing to Sheets.
  if (String(params.website || '').trim() !== '') {
    return jsonOut({ ok: true });
  }

  var email = String(params.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    return jsonOut({ ok: false, error: 'Invalid email address.' });
  }

  var name = cleanText(params.name, 120);
  var rawLane = String(params.lane || 'All').trim();
  var lane = VALID_LANES[rawLane] ? rawLane : 'All';
  var sourcePage = cleanText(params.source_page, 120);
  var utmSource = cleanText(params.utm_source, 120);
  var utmMedium = cleanText(params.utm_medium, 120);
  var utmCampaign = cleanText(params.utm_campaign, 160);
  var now = new Date().toISOString();

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (lockErr) {
    return jsonOut({ ok: false, error: 'Server busy. Please try again in a moment.' });
  }

  try {
    var sheet = getOrCreateSheet_();
    var lastRow = sheet.getLastRow();

    if (lastRow >= 2) {
      var data = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
      for (var i = 0; i < data.length; i++) {
        var existingEmail = String(data[i][1] || '').trim().toLowerCase();
        if (existingEmail === email) {
          var rowNum = i + 2;
          var updatedName = name ? safeCell_(name) : data[i][2];
          var mergedLane = mergeLanes_(String(data[i][3] || ''), lane);
          var keepUtmSource = data[i][5] || safeCell_(utmSource);
          var keepUtmMedium = data[i][6] || safeCell_(utmMedium);
          var keepUtmCampaign = data[i][7] || safeCell_(utmCampaign);

          sheet.getRange(rowNum, 3, 1, 7).setValues([[
            updatedName,
            safeCell_(mergedLane),
            sourcePage ? safeCell_(sourcePage) : data[i][4],
            keepUtmSource,
            keepUtmMedium,
            keepUtmCampaign,
            now
          ]]);

          return jsonOut({ ok: true, status: 'updated', lane: mergedLane });
        }
      }
    }

    sheet.appendRow([
      now,
      safeCell_(email),
      safeCell_(name),
      safeCell_(lane),
      safeCell_(sourcePage),
      safeCell_(utmSource),
      safeCell_(utmMedium),
      safeCell_(utmCampaign),
      now
    ]);

    return jsonOut({ ok: true, status: 'created', lane: lane });
  } catch (err) {
    return jsonOut({ ok: false, error: 'Could not save signup.' });
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function mergeLanes_(existingRaw, incoming) {
  var existing = String(existingRaw || '').replace(/^'/, '').trim();
  if (!existing) return incoming;
  if (existing === 'All' || incoming === 'All') return 'All';

  var seen = {};
  var list = [];
  existing.split(',').concat([incoming]).forEach(function (item) {
    var v = String(item || '').trim();
    if (VALID_LANES[v] && v !== 'All' && !seen[v]) {
      seen[v] = true;
      list.push(v);
    }
  });

  if (seen.Relationship && seen.Health && seen.Finance) {
    return 'All';
  }
  return list.length ? list.join(', ') : incoming;
}

function cleanText(val, maxLen) {
  return String(val || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen || 120);
}

function safeCell_(val) {
  var s = String(val || '');
  if (!s) return '';
  if (/^[=+\-@]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
