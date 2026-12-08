// Alam Bali Santhi - saves guest questionnaires as PDF in Google Drive.
// Paste this whole file into a new Apps Script project (script.google.com), then:
//   1. Run the function "setup" once (it makes the TOKEN password in Project Settings > Script properties and asks for Drive permission)
//   2. Deploy > New deployment > type "Web app" > Execute as: Me > Who has access: Anyone > Deploy > Authorize.
//   3. Put the web app URL in QUESTIONNAIRE_DRIVE_URL and the same password in QUESTIONNAIRE_DRIVE_TOKEN (Coolify environment).
// Result in Drive:  Alam Bali Santhi - Guest Questionnaires / 2026-12 / <Guide name> / <date - guest - package>.pdf

const ROOT_NAME = "Alam Bali Santhi - Guest Questionnaires";
const RATING_COL = { very_good: 1, good: 2, poor: 3 };

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty("TOKEN");
    if (!token || p.token !== token) return out({ ok: false, error: "Wrong token." });

    if (p.oldFileId) {
      try { DriveApp.getFileById(p.oldFileId).setTrashed(true); } catch (err) { /* already gone */ }
    }

    const folder = child(child(rootFolder(), p.month), p.guide);

    // Build a temporary Google Doc, export it as PDF, then delete the doc.
    const doc = DocumentApp.create("tmp " + p.fileName);
    const body = doc.getBody();
    body.setMarginTop(36).setMarginBottom(36).setMarginLeft(48).setMarginRight(48);

    body.appendParagraph("ALAM BALI SANTHI").setAlignment(DocumentApp.HorizontalAlignment.CENTER).setBold(true).setFontSize(11);
    body.appendParagraph(p.title).setAlignment(DocumentApp.HorizontalAlignment.CENTER).setBold(true).setFontSize(14);

    const info = [
      ["Date", p.date],
      ["Name of Guest", p.guest],
      ["Nationality", p.nationality],
      ["Address", p.address],
      ["E-mail", p.email],
      ["Guide", p.guide],
      ["Package", p.package],
    ];
    const infoT = body.appendTable(info);
    infoT.setBorderWidth(0);
    for (let r = 0; r < info.length; r++) { infoT.getCell(r, 0).editAsText().setBold(true).setFontSize(10); infoT.getCell(r, 1).editAsText().setFontSize(10); }
    body.appendParagraph("");

    p.sections.forEach(function (s) {
      if (s.heading) body.appendParagraph(s.heading).setBold(true).setFontSize(11);
      const rows = [["", "Very Good", "Good", "Poor"]];
      s.items.forEach(function (it) {
        const row = [it.item, "", "", ""];
        const c = RATING_COL[it.rating];
        if (c) row[c] = "✔";
        rows.push(row);
      });
      const t = body.appendTable(rows);
      t.editAsText().setFontSize(10);
      for (let c = 1; c <= 3; c++) for (let r = 0; r < rows.length; r++) t.getCell(r, c).getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      t.getRow(0).editAsText().setBold(true);
      t.setColumnWidth(0, 270);
      for (let c = 1; c <= 3; c++) t.setColumnWidth(c, 60);
      body.appendParagraph("");
    });

    const rec = p.recommend === true ? "YES" : p.recommend === false ? "NO" : "-";
    body.appendParagraph(p.recommendQuestion + "   " + rec).setBold(true).setFontSize(10);
    body.appendParagraph("Guest comment: " + (p.comment || "-")).setFontSize(10);
    body.appendParagraph("Guest signature:").setFontSize(10);
    if (p.signature && p.signature.indexOf("base64,") > -1) {
      const blob = Utilities.newBlob(Utilities.base64Decode(p.signature.split("base64,")[1]), "image/png", "signature.png");
      const img = body.appendImage(blob);
      const w = 200; img.setHeight(Math.round(img.getHeight() * w / img.getWidth())).setWidth(w);
    }
    body.appendParagraph("~Peace of Nature from Bali~").setAlignment(DocumentApp.HorizontalAlignment.CENTER).setItalic(true).setFontSize(9);
    doc.saveAndClose();

    const tmp = DriveApp.getFileById(doc.getId());
    const file = folder.createFile(tmp.getAs("application/pdf").setName(p.fileName));
    tmp.setTrashed(true);
    return out({ ok: true, fileId: file.getId(), url: file.getUrl() });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function rootFolder() {
  const it = DriveApp.getFoldersByName(ROOT_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME);
}
function child(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run once: makes a random password (Script property TOKEN) if there is none yet.
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("TOKEN")) props.setProperty("TOKEN", Utilities.getUuid() + Utilities.getUuid().replace(/-/g, ""));
  rootFolder();
}

// Test: makes a sample PDF in Drive under  <root> / 2026-12 / TEST  and writes the result in the execution log.
function testRun() {
  const sample = {
    token: PropertiesService.getScriptProperties().getProperty("TOKEN"),
    month: "2026-12", guide: "TEST", fileName: "TEST - sample questionnaire.pdf",
    title: "EXOTIC OF NUSA PENIDA PACKAGE QUESTIONNAIRE", date: "2026-12-08", guest: "Test Guest", nationality: "-", address: "-", email: "-", package: "Exotic",
    sections: [
      { heading: "", items: [{ item: "Pick-up service", rating: "very_good" }, { item: "Boat transfer safety", rating: "good" }] },
      { heading: "A. SNORKELING TOUR", items: [{ item: "Cleanliness of snorkeling equipment", rating: "poor" }] },
    ],
    recommendQuestion: "Would you recommend Alam Bali Santhi to your friend and crew?", recommend: true, comment: "Test only", signature: "",
  };
  Logger.log(doPost({ postData: { contents: JSON.stringify(sample) } }).getContent());
}
