/**
 * Demo Funcional — Cotizador Express para Servicios Técnicos (CLP + WhatsApp)
 * Soporta personalización en vivo por parámetros URL:
 *   ?empresa=NombreEmpresa&wa=569XXXXXXXX&ciudad=Santiago&rubro=Climatización
 */

const DEMO_CONFIG = {
  empresa: "ClimaSur Express",
  subtitulo: "Climatización Residencial y Comercial",
  ciudad: "Santiago",
  whatsapp: "56912345678", // Reemplazar por el WhatsApp del cliente al clonar
};

const SERVICIOS = {
  instalacion: {
    titulo: "Instalación Split Muro",
    baseMin: 95000,
    baseMax: 115000,
    duracion: "2,5 a 3,5 horas",
    incluye: [
      "Montaje nivelado unidad interior y exterior",
      "Hasta 3 metros de cañería de cobre aislada y desagüe",
      "Soportes metálicos estándar y sellado de perforación",
      "Vacío con bomba y prueba de funcionamiento",
    ],
  },
  mantencion: {
    titulo: "Mantención + Higienización",
    baseMin: 35000,
    baseMax: 45000,
    duracion: "60 a 90 minutos por equipo",
    incluye: [
      "Lavado de serpentín y turbina con lona protectora",
      "Desinfección antibacteriana y limpieza de filtros",
      "Destape y revisión de bandeja de drenaje",
      "Medición de presión de gas y consumo eléctrico",
    ],
  },
  diagnostico: {
    titulo: "Diagnóstico y Recarga Gas",
    baseMin: 45000,
    baseMax: 85000,
    duracion: "1 a 2 horas",
    incluye: [
      "Revisión de presiones R410A / R32 y sensores",
      "Prueba de estanqueidad para detectar fugas",
      "Corrección menor en conexión o válvula",
      "Recarga proporcional según requerimiento técnico",
    ],
  },
  traslado: {
    titulo: "Desinstalación y Traslado",
    baseMin: 125000,
    baseMax: 155000,
    duracion: "3,5 a 4,5 horas",
    incluye: [
      "Recuperación segura del gas en el compresor",
      "Desmontaje completo sin dañar cañerías reutilizables",
      "Reinstalación en nueva ubicación (hasta 3m)",
      "Vacío completo y prueba de rendimiento",
    ],
  },
};

const BTU_EXTRA = {
  "9000": 0,
  "12000": 0,
  "18000": 18000,
  "24000": 32000,
};

const COMUNA_RECARGO = {
  "Providencia": 0,
  "Las Condes": 0,
  "Ñuñoa": 0,
  "Santiago Centro": 0,
  "La Reina": 0,
  "Vitacura": 5000,
  "Lo Barnechea": 10000,
  "San Miguel": 0,
  "Maipú": 5000,
  "La Florida": 5000,
  "Peñalolén": 5000,
  "Puente Alto": 10000,
  "Huechuraba": 5000,
  "Otra comuna": 12000,
};

function sanitizeWaNumber(raw) {
  const digits = String(raw || "").replace(/\D+/g, "");
  return digits.length >= 8 ? digits : DEMO_CONFIG.whatsapp;
}

function formatCLP(value) {
  return "$" + Math.round(value).toLocaleString("es-CL");
}

function readUrlOverrides() {
  if (typeof window === "undefined") return { ...DEMO_CONFIG };
  const params = new URLSearchParams(window.location.search);
  const empresa = (params.get("empresa") || "").trim();
  const ciudad = (params.get("ciudad") || "").trim();
  const rubro = (params.get("rubro") || "").trim();
  const wa = (params.get("wa") || "").trim();

  return {
    empresa: empresa || DEMO_CONFIG.empresa,
    ciudad: ciudad || DEMO_CONFIG.ciudad,
    subtitulo: rubro || DEMO_CONFIG.subtitulo,
    whatsapp: wa ? sanitizeWaNumber(wa) : DEMO_CONFIG.whatsapp,
  };
}

function computeQuote(state) {
  const srv = SERVICIOS[state.servicio] || SERVICIOS.instalacion;
  const qty = Math.max(1, Math.min(10, Number(state.cantidad) || 1));
  const btuAdd =
    state.servicio === "mantencion"
      ? Math.round((BTU_EXTRA[state.btu] || 0) * 0.35)
      : BTU_EXTRA[state.btu] || 0;

  let discount = 0;
  if (qty === 2) discount = 0.1;
  else if (qty === 3) discount = 0.12;
  else if (qty >= 4) discount = 0.15;

  const accessFee = state.acceso === "altura" ? 20000 : 0;
  const urgencyFee = state.urgencia === "prioritaria" ? 15000 : 0;
  const comunaFee = COMUNA_RECARGO[state.comuna] || 0;

  const unitMin = srv.baseMin + btuAdd;
  const unitMax = srv.baseMax + btuAdd;

  const totalMin = Math.round(unitMin * qty * (1 - discount) + accessFee + urgencyFee + comunaFee);
  const totalMax = Math.round(unitMax * qty * (1 - discount) + accessFee + urgencyFee + comunaFee);

  const urgencyLabel =
    state.urgencia === "prioritaria"
      ? "Urgente 24h"
      : state.urgencia === "planificando"
      ? "Solo planificando"
      : "Esta semana";

  const lines = [
    `Hola ${state.empresa}, hice una cotización en su web:`,
    `• Servicio: ${srv.titulo}`,
    `• Equipos: ${qty} equipo(s) de ${Number(state.btu).toLocaleString("es-CL")} BTU`,
    `• Inmueble: ${state.inmueble} (${state.acceso === "altura" ? "acceso en altura" : "acceso normal"})`,
    `• Comuna: ${state.comuna}`,
    `• Urgencia: ${urgencyLabel}`,
    `• Rango mostrado: ${formatCLP(totalMin)} – ${formatCLP(totalMax)} CLP`,
  ];

  if (state.nombre) {
    lines.push(`• Nombre: ${state.nombre}`);
  }
  if (state.nota) {
    lines.push(`• Detalle: ${state.nota}`);
  }
  lines.push("¿Tienen disponibilidad para confirmar valor final y horario?");

  const message = lines.join("\n");
  const waUrl = `https://wa.me/${sanitizeWaNumber(state.whatsapp)}?text=${encodeURIComponent(message)}`;

  return {
    srv,
    qty,
    discount,
    totalMin,
    totalMax,
    message,
    waUrl,
  };
}

function initDemoApp() {
  const brand = readUrlOverrides();

  document.querySelectorAll("[data-brand-name]").forEach((el) => {
    el.textContent = brand.empresa;
  });
  document.querySelectorAll("[data-brand-city]").forEach((el) => {
    el.textContent = brand.ciudad;
  });
  const subEl = document.querySelector("[data-brand-subtitle]");
  if (subEl) subEl.textContent = brand.subtitulo;
  const cityFooterEl = document.querySelector("[data-brand-city-footer]");
  if (cityFooterEl) {
    cityFooterEl.textContent = `Cobertura en ${brand.ciudad} · Lunes a Sábado 08:30–19:30`;
  }
  document.title = `${brand.empresa} | Cotizador Online en ${brand.ciudad}`;

  const directMsg = encodeURIComponent(
    `Hola ${brand.empresa}, vengo desde su página web y necesito cotizar un servicio en ${brand.ciudad}.`
  );
  const directUrl = `https://wa.me/${brand.whatsapp}?text=${directMsg}`;
  ["heroDirectWa", "footerDirectWa", "mobileDirectWa"].forEach((id) => {
    const link = document.getElementById(id);
    if (link) link.href = directUrl;
  });

  const previewBanner = document.getElementById("previewBanner");
  const closePreviewBtn = document.getElementById("closePreviewBanner");
  if (previewBanner && closePreviewBtn) {
    closePreviewBtn.addEventListener("click", () => {
      previewBanner.style.display = "none";
    });
  }

  const form = document.getElementById("quoterForm");
  if (!form) return;

  function goToStep(stepNumber) {
    document.querySelectorAll("[data-step-btn]").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.stepBtn) === stepNumber);
    });
    document.querySelectorAll("[data-step-pane]").forEach((pane) => {
      pane.classList.toggle("is-active", Number(pane.dataset.stepPane) === stepNumber);
    });
  }

  document.querySelectorAll("[data-step-btn]").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(Number(btn.dataset.stepBtn)));
  });

  document.querySelectorAll("[data-next-step]").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(Number(btn.dataset.nextStep)));
  });

  document.querySelectorAll("[data-prev-step]").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(Number(btn.dataset.prevStep)));
  });

  document.querySelectorAll("[data-quick-service]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.quickService;
      const radio = form.querySelector(`input[name="servicio"][value="${value}"]`);
      if (radio) {
        radio.checked = true;
        updateSummary();
      }
      goToStep(2);
      document.getElementById("cotizador")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  function readState() {
    const data = new FormData(form);
    return {
      empresa: brand.empresa,
      whatsapp: brand.whatsapp,
      servicio: data.get("servicio") || "instalacion",
      btu: data.get("btu") || "12000",
      cantidad: data.get("cantidad") || "1",
      inmueble: data.get("inmueble") || "Departamento",
      acceso: data.get("acceso") || "normal",
      comuna: data.get("comuna") || "Providencia",
      urgencia: data.get("urgencia") || "normal",
      nombre: String(data.get("nombre") || "").trim(),
      nota: String(data.get("nota") || "").trim(),
    };
  }

  function updateSummary() {
    const state = readState();
    const quote = computeQuote(state);

    const titleEl = document.getElementById("summaryServiceTitle");
    const subSummaryEl = document.getElementById("summarySubtitle");
    const rangeEl = document.getElementById("summaryPriceRange");
    const durationEl = document.getElementById("summaryDuration");
    const listEl = document.getElementById("summaryIncludedList");
    const previewEl = document.getElementById("waMessagePreview");
    const sendBtn = document.getElementById("btnSendWhatsApp");

    if (titleEl) titleEl.textContent = quote.srv.titulo;
    if (subSummaryEl) {
      subSummaryEl.textContent = `${quote.qty} equipo(s) · ${Number(state.btu).toLocaleString("es-CL")} BTU · ${state.inmueble} · ${state.comuna}`;
    }
    if (rangeEl) {
      rangeEl.textContent = `${formatCLP(quote.totalMin)} – ${formatCLP(quote.totalMax)} CLP`;
    }
    if (durationEl) {
      const discountTxt = quote.discount > 0 ? ` · Incluye ${Math.round(quote.discount * 100)}% dcto. volumen` : "";
      durationEl.textContent = `Duración estimada: ${quote.srv.duracion}${discountTxt}`;
    }
    if (listEl) {
      listEl.innerHTML = "";
      quote.srv.incluye.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        listEl.appendChild(li);
      });
    }
    if (previewEl) previewEl.textContent = quote.message;
    if (sendBtn) sendBtn.href = quote.waUrl;

    return quote;
  }

  form.addEventListener("change", updateSummary);
  form.addEventListener("input", updateSummary);

  const btnStep3 = document.getElementById("btnEnviarStep3");
  if (btnStep3) {
    btnStep3.addEventListener("click", () => {
      const quote = updateSummary();
      window.open(quote.waUrl, "_blank", "noopener,noreferrer");
    });
  }

  const copyBtn = document.getElementById("btnCopySummary");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const quote = updateSummary();
      try {
        await navigator.clipboard.writeText(quote.message);
        copyBtn.textContent = "Copiado";
        setTimeout(() => {
          copyBtn.textContent = "Copiar texto";
        }, 1800);
      } catch {
        copyBtn.textContent = "Usa WhatsApp";
      }
    });
  }

  document.querySelectorAll(".faq-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".faq-item");
      const open = item.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(open));
      const icon = trigger.querySelector(".faq-icon");
      if (icon) icon.textContent = open ? "−" : "+";
    });
  });

  updateSummary();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initDemoApp);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { computeQuote, sanitizeWaNumber, formatCLP, SERVICIOS };
}
