/* ============================================================
   Consigna+ — app.js
   Único lugar para configurar o número de WhatsApp.
   ============================================================ */

const CONFIG = {
  // Somente dígitos, com DDI. Brasil = 55 + DDD + número.
  whatsapp: '5564992300734',
  whatsappLabel: '(64) 99230-0734',

  // Opcional: endpoint que recebe o lead em JSON (POST).
  // Ex.: Google Apps Script, n8n, Make, Formspree, seu backend.
  webhook: '',

  // Opcional: ID do Google Analytics 4 e do Meta Pixel.
  ga4: '',
  metaPixel: '',
};

/* ---------------- WhatsApp ---------------- */
const waBase = () => `https://wa.me/${CONFIG.whatsapp}`;

function waLink(message) {
  return `${waBase()}?text=${encodeURIComponent(message || 'Olá! Quero simular um empréstimo consignado.')}`;
}

function openWhatsApp(message) {
  track('whatsapp_click', { message: (message || '').slice(0, 90) });
  window.open(waLink(message), '_blank', 'noopener');
}

/* ---------------- Tracking (opcional) ---------------- */
function track(event, params = {}) {
  if (window.gtag && CONFIG.ga4) window.gtag('event', event, params);
  if (window.fbq && CONFIG.metaPixel) window.fbq('trackCustom', event, params);
}

/* ---------------- Máscaras ---------------- */
function maskPhone(value) {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function maskMoney(value) {
  const d = value.replace(/\D/g, '').slice(0, 8);
  if (!d) return '';
  return `R$ ${Number(d).toLocaleString('pt-BR')}`;
}

/* ---------------- Validação ---------------- */
function setError(name, message) {
  const input = document.querySelector(`[name="${name}"]`);
  const box = document.querySelector(`[data-err="${name}"]`);
  if (input) input.closest('.field')?.classList.toggle('is-invalid', Boolean(message));
  if (box) {
    box.textContent = message || '';
    box.classList.toggle('show', Boolean(message));
  }
}

function validate(data) {
  let ok = true;

  if (data.nome.trim().length < 3) {
    setError('nome', 'Informe seu nome completo.');
    ok = false;
  } else setError('nome', '');

  const digits = data.tel.replace(/\D/g, '');
  if (digits.length < 10) {
    setError('tel', 'Informe o WhatsApp com DDD.');
    ok = false;
  } else setError('tel', '');

  if (!data.modalidade) {
    setError('modalidade', 'Escolha a modalidade.');
    ok = false;
  } else setError('modalidade', '');

  const lgpdBox = document.querySelector('[data-err="lgpd"]');
  if (!data.lgpd) {
    if (lgpdBox) {
      lgpdBox.textContent = 'É necessário aceitar a Política de Privacidade.';
      lgpdBox.classList.add('show');
    }
    ok = false;
  } else if (lgpdBox) {
    lgpdBox.textContent = '';
    lgpdBox.classList.remove('show');
  }

  return ok;
}

/* ---------------- Persistência do lead ---------------- */
function storeLead(lead) {
  try {
    const key = 'consigna_leads';
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.push(lead);
    localStorage.setItem(key, JSON.stringify(list.slice(-200)));
  } catch (e) { /* storage indisponível: segue o fluxo */ }

  if (CONFIG.webhook) {
    fetch(CONFIG.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
      keepalive: true,
    }).catch(() => { /* falha silenciosa: o WhatsApp já abriu */ });
  }
}

/* ---------------- Mensagem do lead ---------------- */
function buildMessage(lead) {
  const lines = [
    'Olá! Vim pelo site e quero simular um empréstimo consignado.',
    '',
    `Nome: ${lead.nome}`,
    `WhatsApp: ${lead.tel}`,
    `Modalidade: ${lead.modalidade}`,
  ];
  if (lead.valor) lines.push(`Valor desejado: ${lead.valor}`);
  lines.push('', `Origem: ${location.host || 'site local'}`);
  return lines.join('\n');
}

/* ---------------- Formulário ---------------- */
function initForm() {
  const form = document.getElementById('lead-form');
  if (!form) return;

  const tel = form.querySelector('#tel');
  const valor = form.querySelector('#valor');

  tel?.addEventListener('input', (e) => { e.target.value = maskPhone(e.target.value); });
  valor?.addEventListener('input', (e) => { e.target.value = maskMoney(e.target.value); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const lead = {
      nome: form.nome.value.trim(),
      tel: form.tel.value.trim(),
      modalidade: form.modalidade.value,
      valor: form.valor.value.trim(),
      lgpd: form.lgpd.checked,
      ts: new Date().toISOString(),
      page: location.href,
      ref: document.referrer || '',
      utm: new URLSearchParams(location.search).toString(),
    };

    if (!validate(lead)) {
      form.querySelector('.is-invalid input, .is-invalid select')?.focus();
      return;
    }

    storeLead(lead);
    track('lead_submit', { modalidade: lead.modalidade, valor: lead.valor });
    openWhatsApp(buildMessage(lead));
  });
}

/* ---------------- Botões de WhatsApp ---------------- */
function initWaButtons() {
  document.querySelectorAll('[data-wa]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openWhatsApp(el.dataset.wa);
    });
  });

  document.querySelectorAll('[data-wa-label]').forEach((el) => {
    el.textContent = CONFIG.whatsappLabel;
  });
}

/* ---------------- Header ---------------- */
function initHeader() {
  const header = document.getElementById('header');
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');

  const onScroll = () => header?.classList.toggle('is-stuck', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  burger?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });

  nav?.addEventListener('click', (e) => {
    if (e.target.tagName === 'A' && !e.target.hasAttribute('data-wa')) {
      nav.classList.remove('is-open');
      burger?.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ---------------- Reveal on scroll ---------------- */
function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || !items.length) {
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  items.forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i % 3, 2) * 60}ms`;
    io.observe(el);
  });
}

/* ---------------- Cookie / LGPD ---------------- */
function initCookie() {
  const banner = document.getElementById('cookie');
  if (!banner) return;

  let consent = null;
  try { consent = localStorage.getItem('consigna_consent'); } catch (e) {}

  if (!consent) banner.hidden = false;

  document.getElementById('cookie-yes')?.addEventListener('click', () => {
    try { localStorage.setItem('consigna_consent', 'accepted'); } catch (e) {}
    banner.hidden = true;
    track('consent_accepted');
  });

  document.getElementById('cookie-no')?.addEventListener('click', () => {
    try { localStorage.setItem('consigna_consent', 'refused'); } catch (e) {}
    banner.hidden = true;
  });
}

/* ---------------- Analytics (opcional) ---------------- */
function initAnalytics() {
  if (CONFIG.ga4) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.ga4);
  }

  if (CONFIG.metaPixel) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', CONFIG.metaPixel);
    window.fbq('track', 'PageView');
  }
}

/* ---------------- Boot ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  initHeader();
  initWaButtons();
  initForm();
  initReveal();
  initCookie();
  initAnalytics();
});
