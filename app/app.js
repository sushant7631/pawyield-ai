/**
 * PawYield AI — browser UI. All model, validation, export and translation logic
 * lives in the imported modules so it can be tested in Node.
 * License: MIT
 */
import { predictPetProfile, analyzePhotoCounterfactuals, optimizeSponsorAllocation, evaluatePledgeIntegrity } from "./inference.js";
import { analyzeImageDataToFlags } from "./photo-analyzer.js";
import { LANGS, LOCALES, translate, URGENCY_KEYS, CATEGORY_KEYS, milestoneKey } from "./i18n.js";
import { validateFields, createDemoState, buildActionPlan, actionPlanToCSV, actionPlanToJSON, computeEconomics } from "./plan.js";

const $ = (id) => document.getElementById(id);
let weights = null;
let basePets = [];
let state = createDemoState([]);
let lang = "en";
let formOpenedAt = Date.now();
let photoFlags = {};
const messages = {}; // id -> () => string, so statuses re-render when the language changes

const t = (key, params) => translate(lang, key, params);
const fmt = (n) => Math.round(n).toLocaleString(LOCALES[lang]);
const rm = (n) => "RM " + fmt(n);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const urgency = (tier) => t(URGENCY_KEYS[tier] || "uFast");
const msTitle = (m) => t(milestoneKey(m));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "pet";
const kpiHtml = (key, val) => `<div class="kpi"><div class="kpi-label">${esc(t(key))}</div><div class="kpi-val">${esc(val)}</div></div>`;

function setMessage(id, fn, cls) {
  messages[id] = fn;
  $(id).textContent = fn ? fn() : "";
  if (cls !== undefined) $(id).className = cls;
}
const flagText = (check) => check.flagKeys.map((k) => t(k)).join("; ");

/* ---------- Language ---------- */
function applyLang(next) {
  lang = LANGS[next] ? next : "en";
  document.documentElement.lang = LANGS[lang];
  $("descHint").hidden = lang === "en";
  document.title = t("docTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  if (!weights) return;
  renderPresets();
  renderPhotoFlags();
  updatePlanner();
  updatePhotoAnalysis();
  runPortfolioOptimizer();
  renderValidationTables();
  updateEconomics();
  for (const [id, fn] of Object.entries(messages)) $(id).textContent = fn ? fn() : "";
}

/* ---------- Validation ---------- */
function checkFields(ids, summaryId) {
  const res = validateFields(Object.fromEntries(ids.map((id) => [id, $(id).value])));
  for (const id of ids) {
    const err = res.errors[id];
    $(id).setAttribute("aria-invalid", err ? "true" : "false");
    $(id + "-err").textContent = err ? t(err.errorKey, err.params) : "";
  }
  $(summaryId).hidden = res.ok;
  return res;
}

/* ---------- Tab 1: planner ---------- */
function renderPresets() {
  const sel = $("petPresetSelect");
  const current = sel.value;
  sel.innerHTML = state.pets.map((p) => `<option value="${esc(p.id)}">${esc(t("presetOpt", { name: p.name, species: t(p.Type === 2 ? "cat" : "dog"), age: p.Age, shelter: p.shelterName }))}</option>`).join("");
  if (current) sel.value = current;
}

const currentPreset = () => state.pets.find((p) => p.id === $("petPresetSelect").value) || state.pets[0];

function readPetFromForm(clean) {
  const preset = currentPreset();
  return {
    ...preset,
    name: $("inName").value.trim() || t("defaultPet"),
    Type: Number($("inType").value),
    Age: clean.inAge,
    Breed1: Number($("inBreed1").value),
    MaturitySize: Number($("inMaturity").value),
    Vaccinated: Number($("inVacc").value),
    Dewormed: Number($("inDeworm").value),
    Sterilized: Number($("inSteril").value),
    Health: Number($("inHealth").value),
    Quantity: clean.inQty,
    Fee: clean.inFee,
    PhotoAmt: clean.inPhotos,
    Description: $("inDesc").value,
  };
}

function loadPreset(petId) {
  const pet = state.pets.find((p) => p.id === petId);
  if (!pet) return;
  $("petPresetSelect").value = pet.id;
  const map = { inName: pet.name, inType: pet.Type, inAge: pet.Age, inBreed1: pet.Breed1, inMaturity: pet.MaturitySize, inHealth: pet.Health,
    inVacc: pet.Vaccinated, inDeworm: pet.Dewormed, inSteril: pet.Sterilized, inFee: pet.Fee, inPhotos: pet.PhotoAmt, inQty: pet.Quantity, inDesc: pet.Description };
  for (const [id, v] of Object.entries(map)) $(id).value = String(v);
  photoFlags = { ...pet.photoFlags };
  clearPhoto();
  renderPhotoFlags();
  updatePhotoAnalysis();
  updatePlanner();
}

const PLANNER_FIELDS = ["inAge", "inFee", "inPhotos", "inQty"];

function updatePlanner() {
  if (!weights) return;
  const v = checkFields(PLANNER_FIELDS, "plannerError");
  $("plannerKpis").classList.toggle("stale", !v.ok);
  if (!v.ok) {
    $("milestonesList").querySelectorAll("button").forEach((b) => { b.disabled = true; });
    return;
  }
  const pet = readPetFromForm(v.clean);
  const t0 = performance.now();
  const res = predictPetProfile(weights, pet);
  const elapsed = performance.now() - t0;
  $("inferTimeBadge").textContent = t("inferTime", { ms: elapsed < 1 ? "<1" : elapsed.toFixed(1) });
  $("outRiskPct").textContent = (res.prob * 100).toFixed(1) + "%";
  $("outUrgency").innerHTML = `<span class="tier tier-${URGENCY_KEYS[res.care.urgencyTier]}">${esc(urgency(res.care.urgencyTier))}</span>`;
  $("outDays").textContent = t("days", { n: res.care.expectedDays });
  $("outGapRM").textContent = rm(res.care.remainingGapRM);

  const maxAbs = Math.max(0.25, ...res.topDrivers.map((d) => Math.abs(d.contribution)));
  $("driversList").innerHTML = res.topDrivers.map((d) => {
    const pct = Math.min(100, Math.round((Math.abs(d.contribution) / maxAbs) * 100));
    const up = d.contribution >= 0;
    return `<li class="driver-row"><span>${esc(t("d_" + d.feature))}</span><span class="driver-bar-bg" aria-hidden="true"><span class="driver-bar ${up ? "bar-pos" : "bar-neg"}" style="width:${pct}%"></span></span><span class="num">${up ? "+" : "−"}${Math.abs(d.contribution).toFixed(2)}</span></li>`;
  }).join("");

  const list = $("milestonesList");
  const focused = document.activeElement?.dataset?.ms;
  if (res.care.remainingGapRM <= 0) {
    list.innerHTML = `<p class="muted">${esc(t("fullyFunded"))}</p>`;
    return;
  }
  list.innerHTML = res.care.milestones.map((m) => {
    const title = msTitle(m);
    const amt = Math.min(m.amountRM, res.care.remainingGapRM);
    return `<div class="ms-card"><div><div class="ms-title">${esc(title)}</div><div class="ms-cat">${esc(t("directTo", { cat: t(CATEGORY_KEYS[m.category]), shelter: pet.shelterName }))}</div></div>
      <button class="btn btn-sponsor" type="button" data-ms="${m.id}" aria-label="${esc(t("sponsorAria", { amt, title }))}">${esc(t("sponsor", { amt }))}</button></div>`;
  }).join("");
  list.querySelectorAll("button[data-ms]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = res.care.milestones.find((x) => x.id === btn.dataset.ms);
      handlePledge(pet, m, Math.min(m.amountRM, res.care.remainingGapRM));
    });
  });
  if (focused) list.querySelector(`button[data-ms="${focused}"]`)?.focus();
}

function handlePledge(pet, milestone, amountRM) {
  const now = Date.now();
  const event = { petId: pet.id, milestoneId: milestone.id, amountRM, shelterVerified: pet.verified, honeypot: $("botHoneypot").value, formFillMs: now - formOpenedAt, timestampMs: now };
  const check = evaluatePledgeIntegrity(event, state.pledgeHistory);
  if (!check.allowed) {
    setMessage("integrityStatus", () => t("guardBlocked", { risk: check.riskScore, flags: flagText(check) }), "integrity-bar blocked");
    return;
  }
  state.pledgeHistory.push(event);
  const preset = state.pets.find((p) => p.id === pet.id);
  preset.fundedRM = (preset.fundedRM || 0) + amountRM;
  const method = $("payMethod").value;
  state.lastPledge = { petName: pet.name, shelterName: pet.shelterName, titleKey: milestoneKey(milestone), amountRM, donorName: $("donorName").value.trim(), method, at: now };
  setMessage("integrityStatus", () => {
    const ok = t("guardOk", { risk: check.riskScore, amt: amountRM, pet: pet.name, method: t(method) });
    return check.flagKeys.length ? ok + " " + t("guardReview", { flags: flagText(check) }) : ok;
  }, "integrity-bar");
  $("btnDownloadCert").disabled = false;
  updatePlanner();
  runPortfolioOptimizer();
}

function simulateBot() {
  const check = evaluatePledgeIntegrity({ petId: "bot", milestoneId: "bot", amountRM: 15, shelterVerified: true, honeypot: "bot", formFillMs: 120, timestampMs: Date.now() }, state.pledgeHistory);
  setMessage("integrityStatus", () => t("guardBlocked", { risk: check.riskScore, flags: flagText(check) }), "integrity-bar blocked");
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const saveCanvas = (c, name) => c.toBlob((b) => b && saveBlob(b, name), "image/png");

function drawLines(ctx, lines) {
  for (const [font, color, y, text] of lines) { ctx.font = font; ctx.fillStyle = color; ctx.fillText(text, 60, y, 780); }
}

function downloadCareCertificate() {
  const p = state.lastPledge;
  if (!p) return;
  const c = $("certCanvas"); const ctx = c.getContext("2d");
  ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#0f766e"; ctx.lineWidth = 10; ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  drawLines(ctx, [
    ["bold 32px sans-serif", "#134e4a", 90, t("certTitle")],
    ["bold 18px sans-serif", "#92400e", 125, t("certSub")],
    ["22px sans-serif", "#1e293b", 190, t("certTo", { name: p.donorName || t("certDefaultDonor") })],
    ["bold 28px sans-serif", "#1e293b", 245, t("certSponsored", { title: t(p.titleKey), amt: p.amountRM })],
    ["22px sans-serif", "#1e293b", 295, t("certPet", { pet: p.petName })],
    ["22px sans-serif", "#1e293b", 335, t("certShelter", { shelter: p.shelterName })],
    ["16px sans-serif", "#475569", 415, t("certFoot", { date: new Date(p.at).toLocaleDateString(LOCALES[lang]), method: t(p.method) })],
  ]);
  saveCanvas(c, `pawyield-certificate-${slug(p.petName)}.png`);
}

/* ---------- Tab 2: photo ---------- */
function renderPhotoFlags() {
  $("flagsGrid").innerHTML = weights.model_2_pawpularity.flag_columns.map((col) =>
    `<label class="flag-chip"><input type="checkbox" data-flag="${esc(col)}" ${photoFlags[col] ? "checked" : ""} /><span>${esc(t("f_" + col))}</span></label>`).join("");
  $("flagsGrid").querySelectorAll("input[data-flag]").forEach((cb) => cb.addEventListener("change", () => {
    photoFlags[cb.dataset.flag] = cb.checked ? 1 : 0;
    updatePhotoAnalysis();
  }));
}

function model2BeatsBaseline() {
  const m2 = weights.model_2_pawpularity;
  if (typeof m2.beats_baseline === "boolean") return m2.beats_baseline;
  const cv = m2.cv_metrics_5fold || {};
  const b2 = cv.blend_60ridge_40gbdt;
  const d2 = cv.dummy_mean;
  if (!b2 || !d2) return false;
  return (d2.rmse - b2.rmse >= 0.15) && (b2.r2 >= 0.01);
}

function updatePhotoAnalysis() {
  if (!weights) return;
  const res = analyzePhotoCounterfactuals(weights, photoFlags);
  const cv2 = weights.model_2_pawpularity.cv_metrics_5fold;
  const b2 = cv2.blend_60ridge_40gbdt;
  const d2 = cv2.dummy_mean;
  $("outPawScore").textContent = res.score.toFixed(1);
  $("outPawBestFix").textContent = res.recommendations.length ? t("pts", { n: res.recommendations[0].upliftPoints }) : t("optimal");
  $("pawNote").textContent = model2BeatsBaseline()
    ? t("pawNote", { r2: b2.r2 })
    : t("pawNoteBaseline", { rmse: b2.rmse.toFixed(2), dummy: d2.rmse.toFixed(2), r2: b2.r2 });
  $("photoRecsList").innerHTML = res.recommendations.length
    ? res.recommendations.slice(0, 5).map((r) => `<li class="rec-item"><span><strong>${esc(t("f_" + r.flag))}:</strong> ${esc(t(r.tipKey))}</span><strong class="num">${esc(t("pts", { n: r.upliftPoints }))}</strong></li>`).join("")
    : `<li class="rec-item"><span>${esc(t("noRecs"))}</span></li>`;
}

function clearPhoto() {
  const c = $("photoPreviewCanvas");
  c.getContext("2d").clearRect(0, 0, c.width, c.height);
  c.hidden = true;
  $("photoUpload").value = "";
  setMessage("photoMetricsBox", () => t("photoNone"), "metrics-strip");
}

function analyzeCanvas(baseFlags) {
  const c = $("photoPreviewCanvas");
  const a = analyzeImageDataToFlags(c.getContext("2d").getImageData(0, 0, c.width, c.height));
  photoFlags = { ...baseFlags, ...a.suggestedFlags };
  c.hidden = false;
  renderPhotoFlags();
  updatePhotoAnalysis();
  const m = a.metrics;
  setMessage("photoMetricsBox", () => t("photoMetrics", { sharp: m.sharpnessVariance, bright: m.meanBrightness, ratio: m.centerSubjectRatio, light: t(m.lightingKey) }), "metrics-strip");
}

function drawSamplePhoto(sharp) {
  const c = $("photoPreviewCanvas"); const ctx = c.getContext("2d");
  ctx.fillStyle = sharp ? "#e0f2fe" : "#475569"; ctx.fillRect(0, 0, c.width, c.height);
  const dot = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  if (sharp) {
    dot(160, 115, 62, "#b45309"); dot(138, 102, 11, "#fff"); dot(182, 102, 11, "#fff");
    dot(138, 102, 5, "#0f172a"); dot(182, 102, 5, "#0f172a"); dot(160, 128, 8, "#0f172a");
  } else dot(160, 115, 55, "#64748b");
  $("photoUpload").value = "";
  analyzeCanvas({ Eyes: 1, Face: 1 });
}

function handlePhotoUpload(file) {
  if (!file) return;
  const fail = () => setMessage("photoMetricsBox", () => t("photoError"), "metrics-strip is-error");
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) return fail();
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const c = $("photoPreviewCanvas"); const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    const s = Math.min(c.width / img.width, c.height / img.height);
    ctx.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
    URL.revokeObjectURL(url);
    analyzeCanvas(photoFlags);
  };
  img.onerror = () => { URL.revokeObjectURL(url); fail(); };
  img.src = url;
}

function downloadAppealCard() {
  const top = optimizeSponsorAllocation(weights, state.pets, 10, 1).allocations.find((a) => a.remainingGapRM >= 10);
  if (!top) return setMessage("pawboostStatus", () => t("boostAll"), "metrics-strip spaced");
  const pet = top.pet;
  const amount = 10;
  const now = Date.now();
  const event = { petId: pet.id, milestoneId: "pawboost", amountRM: amount, shelterVerified: pet.verified, honeypot: $("botHoneypot").value, formFillMs: now - formOpenedAt, timestampMs: now };
  const check = evaluatePledgeIntegrity(event, state.pledgeHistory);
  if (!check.allowed) return setMessage("pawboostStatus", () => t("guardBlocked", { risk: check.riskScore, flags: flagText(check) }), "metrics-strip spaced is-error");
  state.pledgeHistory.push(event);
  pet.fundedRM = (pet.fundedRM || 0) + amount;
  setMessage("pawboostStatus", () => t("boostOk", { pet: pet.name, shelter: pet.shelterName }), "metrics-strip spaced");
  updatePlanner();
  runPortfolioOptimizer();
  const res = predictPetProfile(weights, pet);
  const m = res.care.milestones[0];
  const c = $("appealCardCanvas"); const ctx = c.getContext("2d");
  ctx.fillStyle = "#134e4a"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#fffdf7"; ctx.fillRect(28, 28, c.width - 56, c.height - 56);
  drawLines(ctx, [
    ["bold 30px sans-serif", "#0f766e", 100, t("cardTitle", { pet: pet.name })],
    ["bold 20px sans-serif", "#92400e", 150, t("cardUrgency", { u: urgency(res.care.urgencyTier), amt: res.care.remainingGapRM })],
    ["20px sans-serif", "#1e293b", 205, t("certShelter", { shelter: pet.shelterName })],
    ["20px sans-serif", "#1e293b", 245, t("cardPledge")],
    ["20px sans-serif", "#1e293b", 290, t("cardTop", { title: msTitle(m), amt: m.amountRM })],
    ["16px sans-serif", "#475569", 430, t("cardFoot")],
  ]);
  saveCanvas(c, `pawboost-card-${slug(pet.name)}.png`);
}

/* ---------- Tab 3: optimizer + export ---------- */
function runPortfolioOptimizer() {
  if (!weights) return null;
  const v = checkFields(["optBudget", "optMaxShare"], "optError");
  $("btnExportCsv").disabled = !v.ok;
  $("btnExportJson").disabled = !v.ok;
  if (!v.ok) { $("optSummary").innerHTML = ""; $("optTableBody").innerHTML = ""; return null; }
  const out = optimizeSponsorAllocation(weights, state.pets, v.clean.optBudget, v.clean.optMaxShare / 100);
  $("optSummary").innerHTML = kpiHtml("kPool", rm(out.budgetRM)) + kpiHtml("kAlloc", rm(out.totalAllocatedRM)) + kpiHtml("kUnalloc", rm(out.unallocatedRM)) + kpiHtml("kSupported", out.petsFunded) + kpiHtml("kFull", out.petsFullyFunded);
  $("optTableBody").innerHTML = out.allocations.length ? out.allocations.map((a) => {
    const cov = Math.min(100, Math.round((a.allocatedRM / a.remainingGapRM) * 100));
    return `<tr><th scope="row">${esc(a.pet.name)}</th><td>${esc(a.pet.shelterName)}</td><td>${(a.prob * 100).toFixed(1)}%</td><td><span class="tier tier-${URGENCY_KEYS[a.urgencyTier]}">${esc(urgency(a.urgencyTier))}</span></td><td>${rm(a.remainingGapRM)}</td><td><strong>${rm(a.allocatedRM)}</strong></td><td>${cov}%</td></tr>`;
  }).join("") : `<tr><td colspan="7">${esc(t("optEmpty"))}</td></tr>`;
  return v.clean;
}

function exportPlan(kind) {
  const v = runPortfolioOptimizer();
  if (!v) return;
  const plan = buildActionPlan(weights, state.pets, v.optBudget, v.optMaxShare);
  const file = `pawyield-shelter-action-plan.${kind}`;
  const blob = kind === "csv"
    ? new Blob(["\ufeff" + actionPlanToCSV(plan)], { type: "text/csv;charset=utf-8" })
    : new Blob([actionPlanToJSON(plan)], { type: "application/json" });
  saveBlob(blob, file);
  setMessage("exportStatus", () => t("exportDone", { file }));
}

/* ---------- Tab 4: validation + economics ---------- */
function renderValidationTables() {
  const ds = weights.data_sources;
  const synthetic = [ds.adoption_model, ds.pawpularity_model].some((s) => String(s).startsWith("synthetic"));
  const b1 = weights.model_1_long_stay.cv_metrics_5fold.blend_55lr_45gbdt;
  const b2 = weights.model_2_pawpularity.cv_metrics_5fold.blend_60ridge_40gbdt;
  const d2 = weights.model_2_pawpularity.cv_metrics_5fold.dummy_mean;
  $("modelSourceBanner").textContent = synthetic
    ? t("srcSynthetic")
    : model2BeatsBaseline()
      ? t("srcOfficial", { auc: b1.roc_auc.toFixed(4), brier: b1.brier_score.toFixed(4), ece: b1.calibration_ece.toFixed(4) })
      : t("srcOfficialBaselinePhoto", { auc: b1.roc_auc.toFixed(4), brier: b1.brier_score.toFixed(4), ece: b1.calibration_ece.toFixed(4), rmse: b2.rmse.toFixed(2), dummy: d2.rmse.toFixed(2), r2: b2.r2 });
  $("dataSourceNote").textContent = t("cvSource", { n1: fmt(ds.adoption_rows), n2: fmt(ds.pawpularity_rows), src: t(synthetic ? "srcShortSyn" : "srcShortOff") });
  const row = (label, cells, hl) => `<tr${hl ? ' class="hl"' : ""}><th scope="row">${esc(label)}</th>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
  $("cvTable1").innerHTML = Object.entries(weights.model_1_long_stay.cv_metrics_5fold).map(([k, v]) => row(t("m_" + k), [v.roc_auc, v.log_loss, v.brier_score, v.calibration_ece, v.top_decile_lift + "×"], k.startsWith("blend"))).join("");
  $("cvTable2").innerHTML = Object.entries(weights.model_2_pawpularity.cv_metrics_5fold).map(([k, v]) => row(t("m_" + k), [v.rmse, v.mae, v.r2], k.startsWith("blend"))).join("");
  $("subgroupTable").innerHTML = Object.entries(weights.model_1_long_stay.subgroup_analysis).map(([k, v]) => row(t("g_" + k), [fmt(v.count), (v.actual_long_stay_rate * 100).toFixed(1) + "%", (v.pred_mean_risk * 100).toFixed(1) + "%", v.roc_auc])).join("");
}

function updateEconomics() {
  const v = checkFields(["econMau", "econConv", "econAvgRM", "econServerUsd"], "econError");
  $("econBreakdown").hidden = !v.ok;
  if (!v.ok) { $("econKpis").innerHTML = ""; return; }
  const { econMau: mau, econConv: convPct, econAvgRM: avgRM, econServerUsd: serverUsdPer1k } = v.clean;
  const e = computeEconomics({ mau, convPct, avgRM, serverUsdPer1k });
  $("econKpis").innerHTML = kpiHtml("kRaised", rm(e.grossRM)) + kpiHtml("kInfer", "$0.00") + kpiHtml("kHost", "$" + e.infraUsd.toFixed(2)) + kpiHtml("kNet", e.netMarginPct.toFixed(1) + "%");
  $("econBreakdown").textContent = t("econBreak", { mau: fmt(mau), donors: fmt(e.donors), avg: avgRM, gross: fmt(e.grossRM), usd: fmt(e.grossUsd), fee: fmt(e.paymentFeeRM), infra: e.infraUsd.toFixed(2), net: fmt(e.netRM), pct: e.netMarginPct.toFixed(1) });
}

/* ---------- Tabs (WAI-ARIA tabs pattern) ---------- */
const tabButtons = [...document.querySelectorAll('[role="tab"]')];
function selectTab(btn, focus = false) {
  for (const b of tabButtons) {
    const on = b === btn;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
    const panel = $(b.getAttribute("aria-controls"));
    panel.hidden = !on;
    panel.classList.toggle("active", on);
  }
  if (focus) btn.focus();
}
tabButtons.forEach((btn, i) => {
  btn.addEventListener("click", () => selectTab(btn));
  btn.addEventListener("keydown", (e) => {
    const n = tabButtons.length;
    const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    selectTab(tabButtons[next], true);
  });
});

/* ---------- Reset + start-up ---------- */
function resetDemo(announce = true) {
  state = createDemoState(basePets);
  for (const [id, val] of Object.entries(state.defaults)) $(id).value = String(val);
  $("donorName").value = "";
  $("botHoneypot").value = "";
  $("payMethod").selectedIndex = 0;
  $("btnDownloadCert").disabled = true;
  setMessage("integrityStatus", () => t("guardReady"), "integrity-bar");
  setMessage("pawboostStatus", () => t("boostNone"), "metrics-strip spaced");
  setMessage("exportStatus", null);
  formOpenedAt = Date.now();
  renderPresets();
  loadPreset(state.pets[0].id);
  runPortfolioOptimizer();
  updateEconomics();
  if (announce) {
    selectTab(tabButtons[0]);
    $("appStatus").textContent = "";
    setTimeout(() => { $("appStatus").textContent = t("resetDone"); }, 50);
  }
}

async function getJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}

async function init() {
  $("langSelect").addEventListener("change", (e) => applyLang(e.target.value));
  try {
    [weights, basePets] = await Promise.all([getJSON("./model-weights.json"), getJSON("./sample-pets.json")]);
    if (!weights?.model_1_long_stay || !weights?.model_2_pawpularity || !Array.isArray(basePets) || !basePets.length) throw new Error("bad data");
  } catch {
    weights = null;
    $("loadError").hidden = false;
    setMessage("loadError", () => t("loadError"));
    $("main").hidden = true;
    return;
  }
  $("petPresetSelect").addEventListener("change", (e) => loadPreset(e.target.value));
  ["inName", "inType", "inAge", "inBreed1", "inMaturity", "inHealth", "inVacc", "inDeworm", "inSteril", "inFee", "inPhotos", "inQty", "inDesc"]
    .forEach((id) => $(id).addEventListener("input", updatePlanner));
  $("btnDownloadCert").addEventListener("click", downloadCareCertificate);
  $("btnSimulateBot").addEventListener("click", simulateBot);
  $("photoUpload").addEventListener("change", (e) => handlePhotoUpload(e.target.files[0]));
  $("btnSampleBlurry").addEventListener("click", () => drawSamplePhoto(false));
  $("btnSampleSharp").addEventListener("click", () => drawSamplePhoto(true));
  $("btnGenAppealCard").addEventListener("click", downloadAppealCard);
  $("btnRunOpt").addEventListener("click", runPortfolioOptimizer);
  ["optBudget", "optMaxShare"].forEach((id) => $(id).addEventListener("input", runPortfolioOptimizer));
  $("btnExportCsv").addEventListener("click", () => exportPlan("csv"));
  $("btnExportJson").addEventListener("click", () => exportPlan("json"));
  ["econMau", "econConv", "econAvgRM", "econServerUsd"].forEach((id) => $(id).addEventListener("input", updateEconomics));
  $("btnReset").addEventListener("click", () => resetDemo(true));

  resetDemo(false);
  applyLang($("langSelect").value);
  document.body.dataset.ready = "true";
}

init();
