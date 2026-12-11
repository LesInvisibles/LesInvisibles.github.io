/* Les Invisibles — statistiques activées uniquement après accord explicite */
(() => {
  'use strict';
  const measurementId = 'G-JWXVDE6PPQ';
  // Mode de vérification : n'envoie aucune mesure Analytics pour cette visite.
  if (new URLSearchParams(window.location.search).has('sans-stats')) return;
  const consentKey = 'lesinvisibles-analytics-consent';

  const removeAnalyticsCookies = () => {
    const names = document.cookie.split(';').map(x => x.trim().split('=')[0]);
    names.filter(name => name === '_ga' || name.startsWith('_ga_') || name === '_gid' || name === '_gat')
      .forEach(name => {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
        document.cookie = name + '=; Max-Age=0; path=/; domain=' + location.hostname + '; SameSite=Lax';
      });
  };

  const saveChoice = value => {
    try { localStorage.setItem(consentKey, value); } catch (_) {}
    if (value !== 'accepted') removeAnalyticsCookies();
    location.reload();
  };

  window.lesInvisiblesManageAnalytics = () => {
    try { localStorage.removeItem(consentKey); } catch (_) {}
    removeAnalyticsCookies();
    location.reload();
  };

  const loadAnalytics = () => {
    if (window.__lesInvisiblesAnalyticsLoaded) return;
    window.__lesInvisiblesAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', measurementId);
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    script.onerror = () => { window.__lesInvisiblesAnalyticsLoaded = false; };
    document.head.appendChild(script);
  };

  let choice = null;
  try { choice = localStorage.getItem(consentKey); } catch (_) {}
  if (choice === 'accepted') { loadAnalytics(); return; }
  // Aucun accord actif : ne conserver aucun ancien cookie Analytics sur ce domaine.
  removeAnalyticsCookies();
  if (choice === 'refused') return;

  const style = document.createElement('style');
  style.textContent = '#li-analytics-consent{position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;max-width:760px;margin:auto;padding:16px 18px;background:#151412;color:#eee9df;border:1px solid #c5a66a;border-radius:10px;box-shadow:0 8px 32px #0009;font:14px/1.5 Arial,sans-serif}#li-analytics-consent p{margin:0 0 12px}#li-analytics-consent a{color:#e0c58f;text-decoration:underline}#li-analytics-consent .li-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}#li-analytics-consent button{padding:9px 14px;border-radius:6px;border:1px solid #c5a66a;background:transparent;color:#eee9df;font-weight:600;cursor:pointer}#li-analytics-consent button.li-accept{background:#c5a66a;color:#090909}';
  document.head.appendChild(style);
  const banner = document.createElement('section');
  banner.id = 'li-analytics-consent';
  banner.setAttribute('role','dialog');
  banner.setAttribute('aria-modal','false');
  banner.setAttribute('aria-label','Choix concernant les statistiques de visite');
  banner.innerHTML = '<p><strong>Mesure d’audience</strong><br>Google Analytics peut mesurer la fréquentation du site. Aucun suivi statistique n’est activé sans votre accord. Vous pouvez accepter ou refuser. <a href="/confidentialite.html">En savoir plus</a>.</p><div class="li-actions"><button type="button" class="li-accept">Accepter</button><button type="button" class="li-refuse">Refuser</button></div>';
  document.body.appendChild(banner);
  banner.querySelector('.li-accept').addEventListener('click', () => saveChoice('accepted'));
  banner.querySelector('.li-refuse').addEventListener('click', () => saveChoice('refused'));
})();