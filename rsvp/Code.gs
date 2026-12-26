// Saves RSVPs from the website into the Google Sheet this script is attached to.
// Setup steps are in the README.

const HEADERS = ['Received', 'Name', 'Attending', 'Guests', 'Note'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);
    const name = text(data.name, 120);
    if (!name) return reply({ ok: false });
    // "website" is a hidden field people never see. Only bots fill it in.
    if (data.website) return reply({ ok: true });

    const attending = data.attending === true;
    const guests = attending ? Math.min(12, Math.max(1, Math.round(Number(data.guests)) || 1)) : 0;
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([new Date(), name, attending ? 'Yes' : 'No', guests, text(data.note, 600)]);
    return reply({ ok: true });
  } catch (error) {
    console.error(error);
    return reply({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

// Trims input and stops Sheets from running text that looks like a formula.
function text(value, max) {
  const clean = String(value == null ? '' : value).trim().slice(0, max);
  return /^[=+\-@]/.test(clean) ? "'" + clean : clean;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
