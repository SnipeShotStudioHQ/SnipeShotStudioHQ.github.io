// Snipe Shot Studio page logic. The page's own form and the assistant both call App.page.

export const SERVICES = {
  trial: { id: "trial", label: "Trial video", price: 10, videos: 1, language: "any" },
  single: { id: "single", label: "Single video", price: 18, videos: 1, language: "any" },
  monthly: { id: "monthly", label: "Monthly pack", price: 120, videos: 8, language: "any" },
};

const MIN_LEAD_DAYS = 2;
const MAX_LEAD_DAYS = 60;
const MIN_GOAL_LENGTH = 12;

const state = {
  selectedService: "trial",
  briefs: [],
  nextReference: 1,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(fromIso, toIso) {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

function earliestDelivery() {
  return addDays(todayIso(), MIN_LEAD_DAYS);
}

function normaliseService(value) {
  const key = String(value || "").trim().toLowerCase();
  if (SERVICES[key]) return key;
  const byLabel = Object.values(SERVICES).find((s) => s.label.toLowerCase() === key);
  return byLabel ? byLabel.id : null;
}

function checkDeadline(deadline) {
  if (!deadline) return { ok: true, deadline: earliestDelivery() };
  const gap = daysBetween(todayIso(), deadline);
  if (gap === null) return { ok: false, reason: "That delivery date is not a date I can read. Use YYYY-MM-DD." };
  if (gap < MIN_LEAD_DAYS) {
    return { ok: false, reason: `The earliest delivery date is ${earliestDelivery()}, two days out. Pick that date or later.` };
  }
  if (gap > MAX_LEAD_DAYS) {
    return { ok: false, reason: `We only take briefs up to ${MAX_LEAD_DAYS} days ahead. Pick a date before ${addDays(todayIso(), MAX_LEAD_DAYS)}.` };
  }
  return { ok: true, deadline };
}

function checkBrief(input = {}) {
  const name = String(input.name || "").trim();
  const email = String(input.email || "").trim();
  const goal = String(input.goal || "").trim();
  const language = String(input.language || "ar-eg").trim();
  const serviceId = normaliseService(input.service ?? state.selectedService);

  if (name.length < 2) return { ok: false, reason: "I need a name to put on the brief." };
  if (!EMAIL.test(email)) return { ok: false, reason: "That email address does not look complete. Check it and try again." };
  if (goal.length < MIN_GOAL_LENGTH) {
    return { ok: false, reason: `Tell me a little more about what the video is for, at least ${MIN_GOAL_LENGTH} characters.` };
  }
  if (!serviceId) {
    return { ok: false, reason: "Pick one of the packages: trial, single or monthly." };
  }
  if (!["ar-eg", "en"].includes(language)) {
    return { ok: false, reason: "We write in Arabic (Egyptian) or English only." };
  }
  const deadlineCheck = checkDeadline(String(input.deadline || "").trim());
  if (!deadlineCheck.ok) return deadlineCheck;

  return { ok: true, brief: { name, email, goal, language, serviceId, deadline: deadlineCheck.deadline } };
}

export const App = {
  page: {
    getStudioState() {
      return {
        studio: "Snipe Shot Studio",
        what_we_make: [
          "Product and offer videos, one product per video",
          "Explainer shorts, one idea per video",
          "Repurposed episodes cut to vertical with new captions",
        ],
        services: Object.values(SERVICES).map((s) => ({
          id: s.id,
          label: s.label,
          price_usd: s.price,
          videos: s.videos,
        })),
        delivery: {
          standard_days: MIN_LEAD_DAYS,
          earliest_delivery: earliestDelivery(),
          latest_brief: addDays(todayIso(), MAX_LEAD_DAYS),
          revisions: 1,
        },
        languages: ["Arabic (Egyptian)", "English"],
        not_supported: [
          "Languages other than Arabic and English",
          "Running ad accounts or media buying",
          "Music with lyrics, religious content, or anything that would put a client page at risk",
          "Payment on this page: the studio sends an invoice after it accepts a brief",
        ],
        selected_service: state.selectedService,
        briefs_received: state.briefs.length,
      };
    },

    selectService(input = {}) {
      const serviceId = normaliseService(input.service);
      if (!serviceId) {
        return { ok: false, reason: "Pick one of the packages: trial, single or monthly." };
      }
      state.selectedService = serviceId;
      return { ok: true, selected_service: serviceId, label: SERVICES[serviceId].label, price_usd: SERVICES[serviceId].price };
    },

    estimateQuote(input = {}) {
      const serviceId = normaliseService(input.service ?? state.selectedService);
      if (!serviceId) return { ok: false, reason: "Pick one of the packages: trial, single or monthly." };
      const deadlineCheck = checkDeadline(String(input.deadline || "").trim());
      if (!deadlineCheck.ok) return deadlineCheck;
      const service = SERVICES[serviceId];
      return {
        ok: true,
        service: service.label,
        price_usd: service.price,
        videos: service.videos,
        delivery_date: deadlineCheck.deadline,
        note: "The studio confirms the quote and sends an invoice before any work starts.",
      };
    },

    submitBrief(input = {}) {
      const checked = checkBrief(input);
      if (!checked.ok) return checked;
      const { brief } = checked;
      const reference = `SS-${String(state.nextReference).padStart(3, "0")}`;
      state.nextReference += 1;
      state.briefs.push({ reference, ...brief });
      state.selectedService = brief.serviceId;
      return {
        ok: true,
        reference,
        service: SERVICES[brief.serviceId].label,
        price_usd: SERVICES[brief.serviceId].price,
        delivery_date: brief.deadline,
        email: brief.email,
        note: "The studio replies to that email with the invoice and the shot list before any work starts.",
      };
    },
  },
};

// Page wiring: the form and the assistant call the same methods.
const form = document.getElementById("brief-form");
const status = document.getElementById("brief-status");
const receipt = document.getElementById("brief-receipt");
const receiptLine = document.getElementById("brief-receipt-line");
const serviceSelect = document.getElementById("brief-service");

function readForm() {
  return {
    name: document.getElementById("brief-name").value,
    email: document.getElementById("brief-email").value,
    goal: document.getElementById("brief-goal").value,
    language: document.getElementById("brief-language").value,
    service: document.getElementById("brief-service").value,
    deadline: document.getElementById("brief-deadline").value,
  };
}

function setStatus(message, isError) {
  if (!status) return;
  status.textContent = message;
  status.className = isError ? "form-status error" : "form-status";
}

if (serviceSelect) {
  serviceSelect.addEventListener("change", () => {
    App.page.selectService({ service: serviceSelect.value });
  });
}

const estimateButton = document.getElementById("brief-estimate");
if (estimateButton) {
  estimateButton.addEventListener("click", () => {
    const result = App.page.estimateQuote(readForm());
    setStatus(result.ok ? `${result.service}: $${result.price_usd}, delivery ${result.delivery_date}.` : result.reason, !result.ok);
  });
}

if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = App.page.submitBrief(readForm());
    if (!result.ok) {
      setStatus(result.reason, true);
      if (receipt) receipt.hidden = true;
      return;
    }
    setStatus("Brief received.", false);
    if (receipt && receiptLine) {
      receiptLine.textContent = `${result.reference}: ${result.service} at $${result.price_usd}, delivery ${result.delivery_date}. The studio replies to ${result.email}.`;
      receipt.hidden = false;
    }
    form.reset();
  });
}

if (typeof window !== "undefined") {
  window.App = App;
}
