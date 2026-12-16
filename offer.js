/**
 * Configuración central de la página de oferta (Operación 100% Autónoma Gmail + PayPal + GitHub Pages).
 */
const OFFER_CONFIG = {
  marca: "CotizaRápido 24h · Farías Digital",
  fundador: "David Farías",
  emailContacto: "menteysistema.media@gmail.com",
  paypalAnticipoUrl: "https://paypal.me/DavidFariasCL/47.5USD",
  paypalBaseUrl: "https://paypal.me/DavidFariasCL",
  demoUrlPublica: "https://df0-0.github.io/cotizarapido-24h/demo/",
  precioOfertaCLP: 89000,
  precioOfertaUSD: 95,
  anticipoUSD: 47.5,
};

function formatCLP(value) {
  return "$" + Math.round(value).toLocaleString("es-CL") + " CLP";
}

function buildOfferMailtoUrl(email = OFFER_CONFIG.emailContacto, subject, body) {
  const s = subject || "Quiero mi web CotizaRápido 24h";
  const b =
    body ||
    "Hola David,\n\nVi la oferta de CotizaRápido 24h y quiero consultar disponibilidad para implementar mi web con cotizador.\n\nNombre de mi empresa:\nRubro / Ciudad:\nNúmero WhatsApp para recibir cotizaciones:\n";
  return `mailto:${email}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
}

function resolveDemoHref() {
  if (typeof window !== "undefined" && window.location.protocol.startsWith("http")) {
    return "./demo/";
  }
  return OFFER_CONFIG.demoUrlPublica;
}

function computeRoi(ticketCLP, costoCLP = OFFER_CONFIG.precioOfertaCLP) {
  const ticket = Number(ticketCLP) || 120000;
  const neto = ticket - costoCLP;
  const trabajosNecesarios = Math.max(1, Math.ceil(costoCLP / ticket));
  return { ticket, neto, trabajosNecesarios };
}

function initOfferPage() {
  const mailtoUrl = buildOfferMailtoUrl();
  ["navEmailLink", "heroEmailLink", "stepsEmailLink", "footerEmailLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = mailtoUrl;
  });

  ["heroPaypalLink", "pricingPaypalLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = OFFER_CONFIG.paypalAnticipoUrl;
  });

  const demoHref = resolveDemoHref();
  ["navDemoLink", "heroDemoLink", "stepsDemoLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = demoHref;
  });

  const slider = document.getElementById("ticketSlider");
  const ticketValueEl = document.getElementById("ticketValue");
  const netProfitEl = document.getElementById("netProfitValue");
  const verdictEl = document.getElementById("roiVerdict");

  function renderRoi() {
    if (!slider) return;
    const { ticket, neto, trabajosNecesarios } = computeRoi(slider.value);
    if (ticketValueEl) ticketValueEl.textContent = formatCLP(ticket);
    if (netProfitEl) {
      netProfitEl.textContent =
        neto >= 0 ? `+${formatCLP(neto)}` : `Recuperas ${Math.round((ticket / OFFER_CONFIG.precioOfertaCLP) * 100)}%`;
    }
    if (verdictEl) {
      if (neto >= 0) {
        verdictEl.textContent = `Con 1 solo cliente cerrado desde tu web ya recuperaste los ${formatCLP(OFFER_CONFIG.precioOfertaCLP)} y ganaste ${formatCLP(neto)} extra. Del segundo cliente en adelante es 100% margen para ti.`;
      } else {
        verdictEl.textContent = `Con apenas ${trabajosNecesarios} trabajos cubres la inversión completa de ${formatCLP(OFFER_CONFIG.precioOfertaCLP)} y tu web queda operativa sin mensualidades.`;
      }
    }
  }

  if (slider) {
    slider.addEventListener("input", renderRoi);
    renderRoi();
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initOfferPage);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { OFFER_CONFIG, buildOfferMailtoUrl, computeRoi };
}
