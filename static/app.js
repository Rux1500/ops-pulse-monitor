const raw = document.getElementById("initial-data").textContent;
let data = JSON.parse(raw);
let lang = localStorage.getItem("ops-pulse-lang") || "en";
let theme = localStorage.getItem("ops-pulse-theme") || "light";

const i18n = {
  en: {
    refresh: "Refresh",
    eyebrow: "Production observability",
    heroTitleA: "Know what is",
    heroTitleB: "down before users do.",
    heroSubtitle: "A compact SRE dashboard for VPS services: whitelisted systemd units, HTTP checks, latency, degraded states and incident summaries.",
    viewDashboard: "View health",
    apiDocs: "API docs",
    fleetScore: "Fleet score",
    services: "Services",
    systemdState: "Systemd state",
    incidents: "Incidents",
    incidentFeed: "Incident feed",
    endpoints: "Endpoints",
    latencyMap: "HTTP latency map",
    servicesOk: "Services OK",
    endpointsOk: "Endpoints OK",
    avgLatency: "Avg latency",
    failures: "Critical failures",
    critical: "critical",
    optional: "optional",
    active: "active",
    failed: "failed",
    degraded: "degraded",
    ok: "ok",
    warning: "warning",
    scoreGood: "nominal",
    scoreMid: "watchlist",
    scoreLow: "incident",
    updated: "updated",
  },
  ru: {
    refresh: "Обновить",
    eyebrow: "Наблюдаемость продакшена",
    heroTitleA: "Узнай, что упало,",
    heroTitleB: "раньше пользователей.",
    heroSubtitle: "Компактный SRE-дашборд для VPS-сервисов: безопасные проверки systemd, HTTP-пробы, задержки, деградации и сводка инцидентов.",
    viewDashboard: "Смотреть здоровье",
    apiDocs: "API",
    fleetScore: "Оценка системы",
    services: "Сервисы",
    systemdState: "Состояние systemd",
    incidents: "Инциденты",
    incidentFeed: "Лента инцидентов",
    endpoints: "Эндпоинты",
    latencyMap: "Карта HTTP-задержек",
    servicesOk: "Сервисов в норме",
    endpointsOk: "Эндпоинтов в норме",
    avgLatency: "Средняя задержка",
    failures: "Критических сбоев",
    critical: "критичный",
    optional: "опциональный",
    active: "активен",
    failed: "сбой",
    degraded: "деградация",
    ok: "норма",
    warning: "предупреждение",
    scoreGood: "номинально",
    scoreMid: "под наблюдением",
    scoreLow: "инцидент",
    updated: "обновлено",
    frontend: "фронтенд",
    api: "API",
    allNominal: "Все наблюдаемые системы в норме",
    noFailures: "В текущем скане нет упавших сервисов или эндпоинтов.",
    serviceDown: "сервис не активен",
    serviceDetail: "Сервис не вернул активное состояние.",
    endpointFailed: "эндпоинт не отвечает",
    elevatedLatency: "повышенная задержка",
    latencyDetailA: "Задержка",
    latencyDetailB: "мс выше порога наблюдения 900 мс.",
  },
};

function t(key) {
  return i18n[lang][key] || i18n.en[key] || key;
}

function applyText() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.getElementById("langToggle").textContent = lang === "en" ? "RU" : "EN";
  document.getElementById("themeToggle").textContent = theme === "dark" ? "☾" : "☀";
}

function applyTheme() {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem("ops-pulse-theme", theme);
}

function scoreLabel(score) {
  if (score >= 85) return t("scoreGood");
  if (score >= 65) return t("scoreMid");
  return t("scoreLow");
}

function badgeClass(ok, degraded = false) {
  if (!ok) return "fail";
  if (degraded) return "warn";
  return "ok";
}

function badgeLabel(ok, degraded = false) {
  if (!ok) return t("failed");
  if (degraded) return t("degraded");
  return t("ok");
}

function statusLabel(status) {
  if (status === "active") return t("active");
  if (status === "failed") return t("failed");
  return status;
}

function kindLabel(kind) {
  if (kind === "frontend") return t("frontend");
  if (kind === "api") return t("api");
  return kind;
}

function severityLabel(severity) {
  if (severity === "ok") return t("ok");
  if (severity === "warning") return t("warning");
  if (severity === "critical") return t("critical");
  return severity;
}

function incidentTitle(incident) {
  if (lang !== "ru") return incident.title;
  if (incident.title === "All monitored systems are nominal") return t("allNominal");
  if (incident.title.endsWith(" service is active")) return `${incident.title.replace(" service is active", "")}: ${t("active")}`;
  if (incident.title.includes(" service is ")) return `${incident.title.split(" service is ")[0]}: ${t("serviceDown")}`;
  if (incident.title.endsWith(" endpoint failed")) return `${incident.title.replace(" endpoint failed", "")}: ${t("endpointFailed")}`;
  if (incident.title.endsWith(" latency is elevated")) return `${incident.title.replace(" latency is elevated", "")}: ${t("elevatedLatency")}`;
  return incident.title;
}

function incidentDetail(incident) {
  if (lang !== "ru") return incident.detail;
  if (incident.detail === "No failing services or endpoints in the current scan.") return t("noFailures");
  if (incident.detail.includes("did not report active state")) return t("serviceDetail");
  const latency = incident.detail.match(/Latency (\d+)ms/);
  if (latency) return `${t("latencyDetailA")} ${latency[1]} ${t("latencyDetailB")}`;
  return incident.detail.replace("request failed", "запрос не выполнен");
}

function renderStats() {
  const s = data.summary;
  document.getElementById("score").textContent = s.health_score;
  document.getElementById("scoreLabel").textContent = scoreLabel(s.health_score);
  document.getElementById("scoreFill").style.width = `${s.health_score}%`;
  document.getElementById("generatedAt").textContent = `${t("updated")}: ${new Date(data.generated_at).toLocaleString()}`;
  document.getElementById("serviceRatio").textContent = `${s.services_ok}/${s.services_total}`;
  document.getElementById("endpointRatio").textContent = `${s.endpoints_ok}/${s.endpoints_total}`;
  document.getElementById("stats").innerHTML = [
    [`${s.services_ok}/${s.services_total}`, t("servicesOk")],
    [`${s.endpoints_ok}/${s.endpoints_total}`, t("endpointsOk")],
    [`${s.avg_latency_ms}ms`, t("avgLatency")],
    [s.critical_failures, t("failures")],
  ].map(([value, label]) => `<article class="stat"><span>${label}</span><strong>${value}</strong></article>`).join("");
}

function renderServices() {
  document.getElementById("servicesList").innerHTML = data.services.map((service) => `
    <article class="service">
      <div class="service-top">
        <div>
          <strong>${service.name}</strong>
          <div class="meta">${service.unit} · ${kindLabel(service.kind)} · ${service.critical ? t("critical") : t("optional")}</div>
        </div>
        <span class="badge ${badgeClass(service.ok)}">${statusLabel(service.status)}</span>
      </div>
    </article>
  `).join("");
}

function renderIncidents() {
  document.getElementById("incidentsList").innerHTML = data.incidents.map((incident) => {
    const cls = incident.severity === "ok" ? "ok" : incident.severity === "warning" ? "warn" : "fail";
    return `
      <article class="incident">
        <div class="incident-top">
          <strong>${incidentTitle(incident)}</strong>
          <span class="badge ${cls}">${severityLabel(incident.severity)}</span>
        </div>
        <p>${incidentDetail(incident)}</p>
      </article>
    `;
  }).join("");
}

function renderEndpoints() {
  document.getElementById("endpointsGrid").innerHTML = data.endpoints.map((endpoint) => {
    const width = Math.min(100, Math.max(6, endpoint.latency_ms / 12));
    return `
      <article class="endpoint">
        <div class="endpoint-top">
          <div>
            <strong>${endpoint.name}</strong>
            <div class="meta">HTTP ${endpoint.status_code || "n/a"} · ${endpoint.latency_ms}ms · ${endpoint.critical ? t("critical") : t("optional")}</div>
          </div>
          <span class="badge ${badgeClass(endpoint.ok, endpoint.degraded)}">${badgeLabel(endpoint.ok, endpoint.degraded)}</span>
        </div>
        <div class="latency-bar"><span style="width:${width}%"></span></div>
      </article>
    `;
  }).join("");
}

function renderAll() {
  applyText();
  applyTheme();
  renderStats();
  renderServices();
  renderIncidents();
  renderEndpoints();
}

async function refreshSnapshot() {
  const button = document.getElementById("refreshBtn");
  button.disabled = true;
  button.textContent = "…";
  try {
    const response = await fetch("/api/snapshot", { cache: "no-store" });
    data = await response.json();
    renderAll();
  } finally {
    button.disabled = false;
    button.textContent = t("refresh");
  }
}

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("refreshBtn").addEventListener("click", refreshSnapshot);
document.getElementById("langToggle").addEventListener("click", () => {
  lang = lang === "en" ? "ru" : "en";
  localStorage.setItem("ops-pulse-lang", lang);
  renderAll();
});
document.getElementById("themeToggle").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  renderAll();
});

renderAll();
