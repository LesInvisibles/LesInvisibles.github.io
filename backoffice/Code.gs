/**
 * LES INVISIBLES — réception privée et modération
 * À installer dans un projet Google Apps Script appartenant au responsable.
 * Aucun secret ne doit être ajouté au site GitHub Pages.
 */
const CFG = {
  SHEET_NAME: 'Contributions',
  TOKEN_TTL_HOURS: 72,
  MAX_MESSAGE: 8000
};

function initialiser() {
  const email = Session.getEffectiveUser().getEmail();
  if (!email) throw new Error("Impossible d'identifier le compte Google propriétaire.");
  const props = PropertiesService.getScriptProperties();
  props.setProperty('ADMIN_EMAIL', email);
  let id = props.getProperty('SHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Les Invisibles — contributions privées');
    id = ss.getId();
    props.setProperty('SHEET_ID', id);
  }
  let sh = ss.getSheetByName(CFG.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(CFG.SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['Reçu le','Type','Nom / pseudo','E-mail','Téléphone','Ville','Rôle','Apport','Disponibilité','Implication','Motivation','Message','Statut','Jeton (empreinte)','Expiration']);
    sh.setFrozenRows(1);
  }
  return 'Initialisation terminée. Feuille privée : ' + ss.getUrl();
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return page_('Merci', 'Votre message a été reçu.'); // champ piège anti-robot
  const type = String(p.type || '').trim();
  const allowed = ['contribution','rejoindre'];
  if (allowed.indexOf(type) < 0) return page_('Envoi impossible', 'Type de formulaire invalide.');
  const email = String(p.email || '').trim();
  const message = String(p.message || p.motivation || '').trim();
  if (type === 'contribution' && !message) return page_('Envoi impossible', 'Le message est obligatoire.');
  if (type === 'rejoindre' && (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))) return page_('Envoi impossible', 'Une adresse e-mail valide est nécessaire.');
  const props = PropertiesService.getScriptProperties();
  const admin = props.getProperty('ADMIN_EMAIL');
  const sheetId = props.getProperty('SHEET_ID');
  if (!admin || !sheetId) return page_('Service non configuré', 'La configuration doit être terminée par le responsable.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return page_('Réessayez', 'Le service est momentanément occupé.');
  try {
    const ss = SpreadsheetApp.openById(sheetId);
    const sh = ss.getSheetByName(CFG.SHEET_NAME);
    const token = Utilities.getUuid() + Utilities.getUuid();
    const expires = new Date(Date.now() + CFG.TOKEN_TTL_HOURS * 3600000);
    const row = [
      new Date(), type, clean_(p.nom), clean_(email), clean_(p.telephone), clean_(p.ville),
      clean_(p.role), clean_(p.apport), clean_(p.disponibilite), clean_(p.implication),
      clean_(p.motivation), clean_(message).slice(0, CFG.MAX_MESSAGE), 'EN ATTENTE',
      digest_(token), expires
    ];
    sh.appendRow(row);
    const rowNo = sh.getLastRow();
    const base = ScriptApp.getService().getUrl();
    const accept = base + '?action=accepter&row=' + rowNo + '&token=' + encodeURIComponent(token);
    const reject = base + '?action=refuser&row=' + rowNo + '&token=' + encodeURIComponent(token);
    const subject = (type === 'rejoindre' ? 'Nouvelle demande — Nous rejoindre' : 'Nouvelle contribution citoyenne') + ' — Les Invisibles';
    const summary = row.slice(1, 12).map((v,i) => ['Type','Nom','E-mail','Téléphone','Ville','Rôle','Apport','Disponibilité','Implication','Motivation','Message'][i] + ' : ' + v).join('\\n\\n');
    const html = '<p>Une nouvelle demande attend votre décision.</p><pre style="white-space:pre-wrap;font:14px Arial">' + esc_(summary) + '</pre><p>Liens valables 72 heures et utilisables une seule fois :</p><p><a href="' + accept + '">ACCEPTER</a> &nbsp; | &nbsp; <a href="' + reject + '">REFUSER</a></p><p>Une acceptation enregistre la décision dans le tableau privé ; elle ne publie rien automatiquement.</p>';
    MailApp.sendEmail({to:admin, subject:subject, body:summary + '\\n\\nACCEPTER : ' + accept + '\\nREFUSER : ' + reject, htmlBody:html});
    return page_('Message transmis', 'Votre message a été transmis à l’équipe. Il sera examiné avant toute suite.');
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.action || !p.row || !p.token) return page_('Les Invisibles', 'Service privé de réception et de modération.');
  const rowNo = Number(p.row);
  if (!Number.isInteger(rowNo) || rowNo < 2) return page_('Lien invalide', 'Ce lien ne peut pas être utilisé.');
  const action = p.action === 'accepter' ? 'ACCEPTÉ — À publier manuellement si souhaité' : p.action === 'refuser' ? 'REFUSÉ' : '';
  if (!action) return page_('Action invalide', 'Cette action n’existe pas.');
  const props = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  const sh = ss.getSheetByName(CFG.SHEET_NAME);
  if (rowNo > sh.getLastRow()) return page_('Lien invalide', 'Cette demande est introuvable.');
  const stored = String(sh.getRange(rowNo,14).getValue());
  const expires = new Date(sh.getRange(rowNo,15).getValue());
  const status = String(sh.getRange(rowNo,13).getValue());
  if (!stored || stored !== digest_(String(p.token)) || Date.now() > expires.getTime() || status !== 'EN ATTENTE') {
    return page_('Lien expiré ou déjà utilisé', 'Aucune modification n’a été effectuée.');
  }
  sh.getRange(rowNo,13).setValue(action);
  sh.getRange(rowNo,14,1,2).clearContent();
  return page_('Décision enregistrée', action + '. Aucune publication automatique n’a été effectuée.');
}

function clean_(v) { return String(v || '').replace(/[\\u0000-\\u001F\\u007F]/g,' ').trim(); }
function digest_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s).map(b => ('0'+(b&255).toString(16)).slice(-2)).join(''); }
function esc_(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function page_(title, msg) {
  return HtmlService.createHtmlOutput('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc_(title)+'</title><body style="font:16px Arial;background:#090909;color:#eee9df;padding:32px;max-width:680px;margin:10vh auto"><h1 style="color:#c5a66a">'+esc_(title)+'</h1><p>'+esc_(msg)+'</p></body></html>');
}
