// Google Apps Script that lets startsy's server send email from the team's own Gmail (teamstartsy@gmail.com).
// Render's free plan blocks Gmail's normal sending, and Brevo replaces a gmail.com sender with its own address.
// This runs inside the team's Google account, so no Gmail password is ever given to the server.
//
// Set up once, signed in as teamstartsy@gmail.com:
// 1. script.google.com -> New project -> paste this file.
// 2. Choose setUp and press Run once: it makes the secret (Project Settings -> Script properties -> SECRET).
// 3. Deploy -> New deployment -> Web app. Execute as: Me. Who has access: Anyone. Allow the permission.
// 4. On Render (startsy-web): GMAIL_RELAY_URL = the web app address, GMAIL_RELAY_SECRET = that SECRET.
// Gmail allows about 100 of these a day; the server sends at most 80.

function setUp() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  Logger.log('Secret is ready. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  var out = function (o) {
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    var m = JSON.parse(e.postData.contents);
    if (!secret || secret.length < 30 || m.secret !== secret) return out({ ok: false, error: 'wrong secret' });
    if (!/^[^\s@,;]+@[^\s@,;]+$/.test(m.to)) return out({ ok: false, error: 'one address only' });
    if (MailApp.getRemainingDailyQuota() < 1) return out({ ok: false, error: 'daily Gmail limit reached' });
    MailApp.sendEmail({ to: m.to, subject: m.subject, body: m.text, htmlBody: m.html, name: 'startsy' });
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
