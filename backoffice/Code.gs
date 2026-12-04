/**
 * LES INVISIBLES — réception privée et modération
 * À installer dans un projet Google Apps Script appartenant au responsable.
 * Aucun secret ne doit être ajouté au site GitHub Pages.
 * Après modification, créer une nouvelle version du déploiement Apps Script.
 */
const CFG = { SHEET_NAME: 'Contributions', TOKEN_TTL_HOURS: 72, MAX_MESSAGE: 8000, MAX_FIELD: 250 };

function initialiser() {
  const email = Session.getEffectiveUser().getEmail();
  if (!email) throw new Error("Impossible d'identifier le compte Google propriétaire.");
  const props = PropertiesService.getScriptProperties();
  props.setProperty('ADMIN_EMAIL', email);
  let id = props.getProperty('SHEET_ID');
  let ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else {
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
  return 'Initialisation terminée. Vérifiez que le partage de la feuille est limité au responsable : ' + ss.getUrl();
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.action) return processAction_(p);
  if (String(p.website || '').trim()) return page_('Merci', 'Votre message a été reçu.');
  const type = String(p.type || '').trim();
  if (['contribution', 'rejoindre'].indexOf(type) < 0) return page_('Envoi impossible', 'Type de formulaire invalide.');
  const email = clean_(p.email, 254);
  const message = clean_(p.message || p.motivation, CFG.MAX_MESSAGE);
  if (type === 'contribution' && !message) return page_('Envoi impossible', 'Le message est obligatoire.');
  if (type === 'rejoindre' && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return page_('Envoi impossible', 'Une adresse e-mail valide est nécessaire.');
  }
  const props = PropertiesService.getScriptProperties();
  const admin = props.getProperty('ADMIN_EMAIL');
  const sheetId = props.getProperty('SHEET_ID');
  if (!admin || !sheetId) return page_('Service non configuré', 'La configuration doit être terminée par le responsable.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return page_('Réessayez', 'Le service est momentanément occupé.');
  try {
    const ss = SpreadsheetApp.openById(sheetId);
    const sh = ss.getSheetByName(CFG.SHEET_NAME);
    if (!sh) return page_('Service indisponible', 'La feuille de réception est introuvable.');
    const token = Utilities.getUuid() + Utilities.getUuid();
    const expires = new Date(Date.now() + CFG.TOKEN_TTL_HOURS * 3600000);
    const row = [
      new Date(), type, clean_(p.nom), email, clean_(p.telephone), clean_(p.ville),
      clean_(p.role), clean_(p.apport), clean_(p.disponibilite), clean_(p.implication),
      clean_(p.motivation), message, 'EN ATTENTE', digest_(token), expires
    ];
    sh.appendRow(row);
    const rowNo = sh.getLastRow();
    const base = ScriptApp.getService().getUrl();
    const accept = base + '?action=accepter&row=' + rowNo + '&token=' + encodeURIComponent(token);
    const reject = base + '?action=refuser&row=' + rowNo + '&token=' + encodeURIComponent(token);
    const subject = (type === 'rejoindre' ? 'Nouvelle demande — Nous rejoindre' : 'Nouvelle contribution citoyenne') + ' — Les Invisibles';
    const labels = ['Type','Nom','E-mail','Téléphone','Ville','Rôle','Apport','Disponibilité','Implication','Motivation','Message'];
    const summary = row.slice(1, 12).map((v, i) => labels[i] + ' : ' + v).join('\n\n');
    const html = '<p>Une nouvelle demande attend votre décision.</p><pre style="white-space:pre-wrap;font:14px Arial">' +
      esc_(summary) + '</pre><p>Liens valables 72 heures et utilisables une seule fois :</p><p><a href="' +
      esc_(accept) + '">OUVRIR LA CONFIRMATION D’ACCEPTATION</a> &nbsp; | &nbsp; <a href="' +
      esc_(reject) + '">OUVRIR LA CONFIRMATION DE REFUS</a></p><p>Un clic sur ces liens n’effectue aucune décision. La confirmation doit être validée sur la page suivante.</p>';
    MailApp.sendEmail({to:admin, subject:subject, body:summary + '\n\nACCEPTER : ' + accept + '\nREFUSER : ' + reject, htmlBody:html});
    return page_('Message transmis', 'Votre message a été transmis à l’équipe. Il sera examiné avant toute suite.');
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.action || !p.row || !p.token) return page_('Les Invisibles', 'Service privé de réception et de modération.');
  const action = p.action === 'accepter' ? 'ACCEPTER' : p.action === 'refuser' ? 'REFUSER' : '';
  if (!action || !/^\d+$/.test(String(p.row)) || String(p.token).length > 128) {
    return page_('Lien invalide', 'Ce lien ne peut pas être utilisé.');
  }
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirmer la décision</title></head>' +
    '<body style="font:16px Arial;background:#090909;color:#eee9df;padding:32px;max-width:680px;margin:10vh auto">' +
    '<h1 style="color:#c5a66a">Confirmer : ' + action + '</h1><p>Cette action sera enregistrée dans le tableau privé. Elle ne publiera aucun contenu sur le site.</p>' +
    '<form method="post"><input type="hidden" name="action" value="' + action.toLowerCase() +
    '"><input type="hidden" name="row" value="' + esc_(p.row) + '"><input type="hidden" name="token" value="' + esc_(p.token) +
    '"><button style="padding:12px 22px" type="submit">Confirmer ' + action + '</button></form></body></html>';
  return HtmlService.createHtmlOutput(html);
}

function processAction_(p) {
  const rowNo = Number(p.row);
  const action = p.action === 'accepter' ? 'ACCEPTÉ — À publier manuellement si souhaité' : p.action === 'refuser' ? 'REFUSÉ' : '';
  if (!action || !Number.isSafeInteger(rowNo) || rowNo < 2 || !p.token || String(p.token).length > 128) {
    return page_('Lien invalide', 'Ce lien ne peut pas être utilisé.');
  }
  const sheetId = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!sheetId) return page_('Service non configuré', 'La configuration doit être terminée par le responsable.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return page_('Réessayez', 'Le service est momentanément occupé.');
  try {
    const sh = SpreadsheetApp.openById(sheetId).getSheetByName(CFG.SHEET_NAME);
    if (!sh || rowNo > sh.getLastRow()) return page_('Lien invalide', 'Cette demande est introuvable.');
    const stored = String(sh.getRange(rowNo, 14).getValue());
    const expires = sh.getRange(rowNo, 15).getValue();
    const expiryTime = expires instanceof Date ? expires.getTime() : NaN;
    const status = String(sh.getRange(rowNo, 13).getValue());
    if (!stored || stored !== digest_(String(p.token)) || !Number.isFinite(expiryTime) ||
        Date.now() > expiryTime || status !== 'EN ATTENTE') {
      return page_('Lien expiré ou déjà utilisé', 'Aucune modification n’a été effectuée.');
    }
    sh.getRange(rowNo, 13).setValue(action);
    sh.getRange(rowNo, 14, 1, 2).clearContent();
    return page_('Décision enregistrée', action + '. Aucune publication automatique n’a été effectuée.');
  } finally { lock.releaseLock(); }
}

function clean_(value, maxLength) {
  let s = String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  s = s.slice(0, maxLength || CFG.MAX_FIELD);
  if (/^[=+@-]/.test(s)) s = "'" + s;
  return s;
}
function digest_(value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8);
  return bytes.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}
function esc_(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
function page_(title, message) {
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc_(title) + ' — Les Invisibles</title></head><body style="font:16px/1.6 Arial,sans-serif;background:#090909;color:#eee9df;padding:32px;max-width:680px;margin:10vh auto">' +
    '<h1 style="color:#c5a66a">' + esc_(title) + '</h1><p>' + esc_(message) +
    '</p><p><a style="color:#c5a66a" href="https://lesinvisibles.github.io/">Retour au site Les Invisibles</a></p></body></html>';
  return HtmlService.createHtmlOutput(html);
}
