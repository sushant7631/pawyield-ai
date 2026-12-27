import {
  predictPetProfile,
  analyzePhotoCounterfactuals,
  optimizeSponsorAllocation,
  evaluatePledgeIntegrity,
} from "./inference.js";
import { analyzeImageDataToFlags } from "./photo-analyzer.js";

const I18N = {
  en: {
    subtitle: "Zero-Cost Shelter Fundraising & Micro-Sponsorship Engine · Built for PetFinder.my AI Fur Good",
    tab1: "1. Pet Risk & Micro-Sponsor",
    tab2: "2. Photo Appeal & PawBoost",
    tab3: "3. Sponsor Portfolio Optimizer",
    tab4: "4. ML Validation & Economics",
    hPetInput: "Shelter Pet Profile (Test Any Fresh Input)",
    hRiskOutput: "AI Fundraising Priority & Micro-Sponsorship Plan",
    hMilestones: "Sponsor a Specific Care Milestone (Simulated Sandbox)",
    sponsorBtn: "Sponsor",
  },
  bm: {
    subtitle: "Enjin Pengumpulan Dana & Tajaan Mikro Kos Sifar · Untuk PetFinder.my AI Fur Good",
    tab1: "1. Risiko & Tajaan Mikro",
    tab2: "2. Skor Foto & PawBoost",
    tab3: "3. Pengoptimum Dana Penaja",
    tab4: "4. Pengesahan ML & Kos",
    hPetInput: "Profil Haiwan Perlindungan (Uji Input Baharu)",
    hRiskOutput: "Keutamaan Dana AI & Pelan Tajaan Mikro",
    hMilestones: "Taja Peringkat Penjagaan Khusus (Simulasi Sandbox)",
    sponsorBtn: "Taja",
  },
  zh: {
    subtitle: "零服务器推理成本动物庇护所智能募款引擎 · 为 PetFinder.my AI Fur Good 打造",
    tab1: "1. 滞留风险与微赞助",
    tab2: "2. 照片吸引力与募款卡",
    tab3: "3. 赞助池分配优化器",
    tab4: "4. 模型验证与成本测算",
    hPetInput: "庇护所动物档案（支持任意新输入测试）",
    hRiskOutput: "AI 募款优先级与微赞助方案",
    hMilestones: "赞助具体照护里程碑（沙盒模拟）",
    sponsorBtn: "赞助",
  },
};

let weights = null;
let samplePets = [];
let currentLang = "en";
let pledgeHistory = [];
let lastPledge = null;
let formOpenedAt = Date.now();
let currentPhotoFlags = {
  "Subject Focus": 0, Eyes: 1, Face: 1, Near: 0, Action: 0, Accessory: 0,
  Group: 0, Collage: 0, Human: 0, Occlusion: 1, Info: 0, Blur: 1,
};

const $ = (id) => document.getElementById(id);

function applyLang(lang) {
  currentLang = lang;
  const t = I18N[lang] || I18N.en;
  $("subtitle").textContent = t.subtitle;
  $("tabBtnPlanner").textContent = t.tab1;
  $("tabBtnPhoto").textContent = t.tab2;
  $("tabBtnPortfolio").textContent = t.tab3;
  $("tabBtnValidation").textContent = t.tab4;
  $("hPetInput").textContent = t.hPetInput;
  $("hRiskOutput").textContent = t.hRiskOutput;
  $("hMilestones").textContent = t.hMilestones;
  updatePlanner();
}

function readPetFromForm() {
  const preset = samplePets.find((p) => p.id === $("petPresetSelect").value) || samplePets[0];
  return {
    id: preset ? preset.id : "CUSTOM-01",
    name: $("inName").value.trim() || "Rescue Pet",
    shelterId: preset ? preset.shelterId : "MY-DEMO-01",
    shelterName: preset ? preset.shelterName : "Verified Demo Shelter",
    verified: true,
    Type: Number($("inType").value),
    Age: Number($("inAge").value),
    Breed1: Number($("inBreed1").value),
    Breed2: preset ? preset.Breed2 : 0,
    MaturitySize: Number($("inMaturity").value),
    FurLength: preset ? preset.FurLength : 1,
    Vaccinated: Number($("inVacc").value),
    Dewormed: Number($("inDeworm").value),
    Sterilized: Number($("inSteril").value),
    Health: Number($("inHealth").value),
    Quantity: Number($("inQty").value),
    Fee: Number($("inFee").value),
    PhotoAmt: Number($("inPhotos").value),
    VideoAmt: preset ? preset.VideoAmt : 0,
    Description: $("inDesc").value,
    fundedRM: preset ? preset.fundedRM : 0,
  };
}

function loadPreset(petId) {
  const pet = samplePets.find((p) => p.id === petId);
  if (!pet) return;
  $("inName").value = pet.name;
  $("inType").value = String(pet.Type);
  $("inAge").value = String(pet.Age);
  $("inBreed1").value = String(pet.Breed1);
  $("inMaturity").value = String(pet.MaturitySize);
  $("inHealth").value = String(pet.Health);
  $("inVacc").value = String(pet.Vaccinated);
  $("inDeworm").value = String(pet.Dewormed);
  $("inSteril").value = String(pet.Sterilized);
  $("inFee").value = String(pet.Fee);
  $("inPhotos").value = String(pet.PhotoAmt);
  $("inQty").value = String(pet.Quantity);
  $("inDesc").value = pet.Description;
  if (pet.photoFlags) {
    currentPhotoFlags = { ...pet.photoFlags };
    renderPhotoFlags();
    updatePhotoAnalysis();
  }
  formOpenedAt = Date.now();
  updatePlanner();
}

function updatePlanner() {
  if (!weights) return;
  const pet = readPetFromForm();
  const t0 = performance.now();
  const res = predictPetProfile(weights, pet);
  const dt = Math.max(0.05, performance.now() - t0);

  $("inferTimeBadge").textContent = `Browser inference: ${dt.toFixed(2)} ms ($0.00)`;
  $("outRiskPct").textContent = `${(res.prob * 100).toFixed(1)}%`;
  $("outUrgency").textContent = res.care.urgencyTier;
  $("outDays").textContent = `${res.care.expectedDays}d`;
  $("outGapRM").textContent = `RM ${res.care.remainingGapRM}`;

  // Render additive drivers
  const maxAbs = Math.max(0.25, ...res.topDrivers.map((d) => Math.abs(d.contribution)));
  $("driversList").innerHTML = res.topDrivers
    .map((d) => {
      const pct = Math.min(100, Math.round((Math.abs(d.contribution) / maxAbs) * 100));
      const cls = d.contribution >= 0 ? "bar-pos" : "bar-neg";
      const sign = d.contribution >= 0 ? "+" : "";
      return `<div class="driver-row">
        <span>${d.label}</span>
        <div class="driver-bar-bg"><div class="driver-bar ${cls}" style="width:${pct}%"></div></div>
        <span>${sign}${d.contribution.toFixed(2)}</span>
      </div>`;
    })
    .join("");

  // Render care milestones
  const btnText = (I18N[currentLang] || I18N.en).sponsorBtn;
  $("milestonesList").innerHTML = res.care.milestones
    .map((m) => {
      const label = currentLang === "bm" ? m.titleBM : currentLang === "zh" ? m.titleZH : m.title;
      return `<div class="ms-card">
        <div>
          <div class="ms-title">${label}</div>
          <div class="ms-cat">${m.category} · Direct to ${pet.shelterName}</div>
        </div>
        <button class="btn btn-sponsor" data-ms="${m.id}" data-amt="${m.amountRM}" data-title="${label}">
          ${btnText} RM ${m.amountRM}
        </button>
      </div>`;
    })
    .join("");

  $("milestonesList").querySelectorAll("button[data-ms]").forEach((btn) => {
    btn.addEventListener("click", () => {
      handleSimulatedPledge(pet, btn.dataset.ms, btn.dataset.title, Number(btn.dataset.amt), false);
    });
  });
}

function handleSimulatedPledge(pet, milestoneId, milestoneTitle, amountRM, simulateBot) {
  const now = Date.now();
  const event = {
    petId: pet.id,
    milestoneId,
    amountRM,
    shelterVerified: pet.verified,
    honeypot: simulateBot ? "bot-autofill-spam" : $("botHoneypot").value,
    formFillMs: simulateBot ? 120 : now - formOpenedAt,
    timestampMs: now,
  };
  const check = evaluatePledgeIntegrity(event, pledgeHistory);
  const bar = $("integrityStatus");
  if (!check.allowed) {
    bar.className = "integrity-bar blocked";
    bar.textContent = `Integrity Guard BLOCKED (Risk ${check.riskScore}/100): ${check.flags.join("; ")}`;
    return;
  }
  pledgeHistory.push(event);
  // Update local funded state for the selected preset
  const preset = samplePets.find((p) => p.id === pet.id);
  if (preset) preset.fundedRM = (preset.fundedRM || 0) + amountRM;
  lastPledge = {
    petName: pet.name,
    shelterName: pet.shelterName,
    milestoneTitle,
    amountRM,
    donorName: $("donorName").value.trim() || "Kind Animal Lover",
    method: $("payMethod").value,
    dateStr: new Date().toLocaleDateString(),
  };
  bar.className = "integrity-bar";
  bar.textContent = `SANDBOX PLEDGE VERIFIED (Risk ${check.riskScore}/100): RM ${amountRM} for ${pet.name} via ${lastPledge.method}. Zero real charge. Digital Care Certificate ready!`;
  $("btnDownloadCert").disabled = false;
  updatePlanner();
  runPortfolioOptimizer();
}

function downloadCareCertificate() {
  if (!lastPledge) return;
  const c = $("certCanvas");
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#0f766e";
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  ctx.fillStyle = "#134e4a";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("PawYield AI · Digital Care Certificate", 56, 86);
  ctx.fillStyle = "#d97706";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("SIMULATED SANDBOX PLEDGE · PETFINDER.MY AI FUR GOOD", 56, 120);
  ctx.fillStyle = "#1e293b";
  ctx.font = "22px sans-serif";
  ctx.fillText(`Awarded to: ${lastPledge.donorName}`, 56, 185);
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(`Sponsored: ${lastPledge.milestoneTitle} (RM ${lastPledge.amountRM})`, 56, 240, 790);
  ctx.font = "22px sans-serif";
  ctx.fillText(`For Rescue Pet: ${lastPledge.petName}`, 56, 290, 790);
  ctx.fillText(`Verified Shelter: ${lastPledge.shelterName}`, 56, 330, 790);
  ctx.fillStyle = "#64748b";
  ctx.font = "16px sans-serif";
  ctx.fillText(`Date: ${lastPledge.dateStr} · Payment Hook: ${lastPledge.method} · 100% Digital (Zero Shipping)`, 56, 415, 790);

  const link = document.createElement("a");
  link.download = `pawyield-certificate-${lastPledge.petName.toLowerCase().replace(/\s+/g, "-")}.png`;
  link.href = c.toDataURL("image/png");
  link.click();
}

function renderPhotoFlags() {
  const cols = weights.model_2_pawpularity.flag_columns;
  $("flagsGrid").innerHTML = cols
    .map((col) => {
      const checked = currentPhotoFlags[col] ? "checked" : "";
      return `<label class="flag-chip"><input type="checkbox" data-flag="${col}" ${checked} /> <span>${col}</span></label>`;
    })
    .join("");
  $("flagsGrid").querySelectorAll("input[data-flag]").forEach((cb) => {
    cb.addEventListener("change", () => {
      currentPhotoFlags[cb.dataset.flag] = cb.checked ? 1 : 0;
      updatePhotoAnalysis();
    });
  });
}

function updatePhotoAnalysis() {
  if (!weights) return;
  const res = analyzePhotoCounterfactuals(weights, currentPhotoFlags);
  $("outPawScore").textContent = res.score.toFixed(1);
  $("outPawBestFix").textContent = res.recommendations.length
    ? `+${res.recommendations[0].upliftPoints} pts`
    : "Optimal!";
  $("photoRecsList").innerHTML = res.recommendations.length
    ? res.recommendations
        .slice(0, 5)
        .map(
          (r) => `<div class="rec-item">
            <span><strong>${r.flag}:</strong> ${r.tip}</span>
            <strong>+${r.upliftPoints} pts</strong>
          </div>`
        )
        .join("")
    : `<div class="rec-item"><span>Great framing! All major composition signals look strong.</span><strong>Top tier</strong></div>`;
}

function drawSyntheticTestPhoto(sharp) {
  const c = $("photoPreviewCanvas");
  const ctx = c.getContext("2d");
  ctx.fillStyle = sharp ? "#e0f2fe" : "#475569";
  ctx.fillRect(0, 0, c.width, c.height);
  if (sharp) {
    // Crisp high-contrast center pet portrait illustration
    ctx.fillStyle = "#b45309";
    ctx.beginPath(); ctx.arc(160, 115, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(138, 102, 11, 0, Math.PI * 2); ctx.arc(182, 102, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.arc(138, 102, 5, 0, Math.PI * 2); ctx.arc(182, 102, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(160, 128, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    // Low-contrast blurry dark blob
    ctx.fillStyle = "#64748b";
    ctx.beginPath(); ctx.arc(160, 115, 55, 0, Math.PI * 2); ctx.fill();
  }
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const analysis = analyzeImageDataToFlags(imgData);
  currentPhotoFlags = { "Subject Focus": 0, Eyes: 1, Face: 1, Action: 0, Accessory: 0, Group: 0, Collage: 0, Human: 0, Occlusion: 0, Info: 0, ...analysis.suggestedFlags };
  renderPhotoFlags();
  updatePhotoAnalysis();
  $("photoMetricsBox").textContent = `Sharpness Var: ${analysis.metrics.sharpnessVariance} | Brightness: ${analysis.metrics.meanBrightness} | Center Ratio: ${analysis.metrics.centerSubjectRatio} | ${analysis.metrics.lightingNote}`;
}

function handlePhotoUpload(file) {
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const c = $("photoPreviewCanvas");
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const analysis = analyzeImageDataToFlags(ctx.getImageData(0, 0, c.width, c.height));
    currentPhotoFlags = { ...currentPhotoFlags, ...analysis.suggestedFlags };
    renderPhotoFlags();
    updatePhotoAnalysis();
    $("photoMetricsBox").textContent = `Client-side analysis complete (0 bytes uploaded): Sharpness Var ${analysis.metrics.sharpnessVariance} | Brightness ${analysis.metrics.meanBrightness} | Center Ratio ${analysis.metrics.centerSubjectRatio} | ${analysis.metrics.lightingNote}. Blur and Near were estimated; check the other flags.`;
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => { $("photoMetricsBox").textContent = "That file could not be read as an image. Try a JPG or PNG."; };
  img.src = URL.createObjectURL(file);
}

function downloadAppealCard() {
  const top = optimizeSponsorAllocation(weights, samplePets, 10, 1).allocations[0];
  if (!top) { $("pawboostStatus").textContent = "Every demo pet is fully funded."; return; }
  const pet = top.pet;
  const event = { petId: pet.id, milestoneId: "pawboost", amountRM: 10, shelterVerified: pet.verified, honeypot: $("botHoneypot").value, formFillMs: Date.now() - formOpenedAt, timestampMs: Date.now() };
  const check = evaluatePledgeIntegrity(event, pledgeHistory);
  if (!check.allowed) { $("pawboostStatus").textContent = `Integrity Guard BLOCKED: ${check.flags.join("; ")}`; return; }
  pledgeHistory.push(event);
  pet.fundedRM = (pet.fundedRM || 0) + 10;
  $("pawboostStatus").textContent = `SANDBOX: RM10 credited to ${pet.name} at ${pet.shelterName}. No real charge.`;
  updatePlanner();
  runPortfolioOptimizer();
  const res = predictPetProfile(weights, pet);
  const c = $("appealCardCanvas");
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#134e4a";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(28, 28, c.width - 56, c.height - 56);
  ctx.fillStyle = "#0f766e";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(`Help ${pet.name} Find a Forever Home 🐾`, 60, 95, 780);
  ctx.fillStyle = "#d97706";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(`Urgency: ${res.care.urgencyTier} · Care Funding Needed: RM ${res.care.remainingGapRM}`, 60, 140);
  ctx.fillStyle = "#1e293b";
  ctx.font = "20px sans-serif";
  ctx.fillText(`Shelter: ${pet.shelterName}`, 60, 195, 780);
  ctx.fillText(`I pledged RM10 (sandbox) through PawBoost.`, 60, 235, 780);
  ctx.fillText(`Top Milestone: ${res.care.milestones[0]?.title || "7 Days of Shelter Care"} (RM ${res.care.milestones[0]?.amountRM || 15})`, 60, 280, 780);
  ctx.fillStyle = "#475569";
  ctx.font = "16px sans-serif";
  ctx.fillText("Generated 100% client-side by PawYield AI · Zero server cost · PetFinder.my AI Fur Good", 60, 430, 780);

  const link = document.createElement("a");
  link.download = `pawboost-card-${pet.name.toLowerCase().replace(/\s+/g, "-")}.png`;
  link.href = c.toDataURL("image/png");
  link.click();
}

function runPortfolioOptimizer() {
  if (!weights) return;
  const budget = Number($("optBudget").value) || 0;
  const maxShare = (Number($("optMaxShare").value) || 40) / 100;
  const out = optimizeSponsorAllocation(weights, samplePets, budget, maxShare);

  $("optSummary").innerHTML = `
    <div class="kpi"><div class="kpi-label">Sponsor Pool</div><div class="kpi-val">RM ${out.budgetRM}</div></div>
    <div class="kpi"><div class="kpi-label">Allocated</div><div class="kpi-val">RM ${out.totalAllocatedRM}</div></div>
    <div class="kpi"><div class="kpi-label">Unallocated</div><div class="kpi-val">RM ${out.unallocatedRM}</div></div>
    <div class="kpi"><div class="kpi-label">Pets Supported</div><div class="kpi-val">${out.petsFunded}</div></div>
    <div class="kpi"><div class="kpi-label">Fully Funded</div><div class="kpi-val">${out.petsFullyFunded}</div></div>
  `;

  $("optTableBody").innerHTML = out.allocations
    .map((a) => {
      const cov = Math.min(100, Math.round((a.allocatedRM / Math.max(1, a.remainingGapRM)) * 100));
      return `<tr>
        <td><strong>${a.pet.name}</strong></td>
        <td>${a.pet.shelterName}</td>
        <td>${(a.prob * 100).toFixed(1)}%</td>
        <td>${a.urgencyTier}</td>
        <td>RM ${a.remainingGapRM}</td>
        <td><strong>RM ${a.allocatedRM}</strong></td>
        <td>${cov}%</td>
      </tr>`;
    })
    .join("");
}

function renderValidationTables() {
  const ds = weights.data_sources;
  const synthetic = String(ds.adoption_model).startsWith("synthetic") || String(ds.pawpularity_model).startsWith("synthetic");
  $("modelSourceBanner").textContent = synthetic
    ? "Prototype notice: the current model weights were trained on synthetic test data, not the official Kaggle datasets."
    : "Model weights trained on the official Kaggle starter datasets.";
  $("pawR2").textContent = String(weights.model_2_pawpularity.cv_metrics_5fold.blend_60ridge_40gbdt.r2);
  $("dataSourceNote").textContent = `Weights source: Model 1 (${ds.adoption_rows.toLocaleString()} rows, ${ds.adoption_model}) · Model 2 (${ds.pawpularity_rows.toLocaleString()} rows, ${ds.pawpularity_model}).`;

  const cv1 = weights.model_1_long_stay.cv_metrics_5fold;
  $("cvTable1").innerHTML = Object.entries(cv1)
    .map(([k, v]) => `<tr><td>${k}</td><td>${v.roc_auc}</td><td>${v.log_loss}</td><td>${v.brier_score}</td><td>${v.calibration_ece}</td><td>${v.top_decile_lift}x</td></tr>`)
    .join("");

  const cv2 = weights.model_2_pawpularity.cv_metrics_5fold;
  $("cvTable2").innerHTML = Object.entries(cv2)
    .map(([k, v]) => `<tr><td>${k}</td><td>${v.rmse}</td><td>${v.mae}</td><td>${v.r2}</td></tr>`)
    .join("");

  const sg = weights.model_1_long_stay.subgroup_analysis;
  $("subgroupTable").innerHTML = Object.entries(sg)
    .map(([k, v]) => `<tr><td>${k}</td><td>${v.count}</td><td>${(v.actual_long_stay_rate * 100).toFixed(1)}%</td><td>${(v.pred_mean_risk * 100).toFixed(1)}%</td><td>${v.roc_auc}</td></tr>`)
    .join("");
}

function updateEconomics() {
  const mau = Math.max(100, Number($("econMau").value) || 1000);
  const conv = Math.max(0.1, Number($("econConv").value) || 3.5) / 100;
  const avgRM = Math.max(5, Number($("econAvgRM").value) || 38);
  const serverUsdPer1k = Math.max(0, Number($("econServerUsd").value) || 0);

  const fx = 4.45; // RM per USD planning rate
  const donors = Math.round(mau * conv);
  const grossRM = donors * avgRM;
  const grossUsd = grossRM / fx;
  const paymentFeeRM = donors * (avgRM * 0.02 + 1.0); // ~2% + RM1 FPX/Stripe MY estimate
  const infraUsd = (mau / 1000) * serverUsdPer1k;
  const infraRM = infraUsd * fx;
  const netRM = Math.max(0, grossRM - paymentFeeRM - infraRM);
  const netMarginPct = grossRM > 0 ? (netRM / grossRM) * 100 : 0;

  $("econKpis").innerHTML = `
    <div class="kpi"><div class="kpi-label">Est. Monthly Raised</div><div class="kpi-val">RM ${grossRM.toLocaleString()}</div></div>
    <div class="kpi"><div class="kpi-label">ML Inference Cost</div><div class="kpi-val">$0.00</div></div>
    <div class="kpi"><div class="kpi-label">Hosting + Ledger</div><div class="kpi-val">$${infraUsd.toFixed(2)}</div></div>
    <div class="kpi"><div class="kpi-label">Net to Animals</div><div class="kpi-val">${netMarginPct.toFixed(1)}%</div></div>
  `;
  $("econBreakdown").textContent = `At ${mau.toLocaleString()} MAU (${donors} micro-sponsors/mo × RM ${avgRM}), gross funds = RM ${grossRM.toLocaleString()} (~$${grossUsd.toFixed(0)} USD). After est. Malaysia gateway fees (RM ${Math.round(paymentFeeRM)}) and optional serverless ledger ($${infraUsd.toFixed(2)}), RM ${Math.round(netRM).toLocaleString()} (${netMarginPct.toFixed(1)}%) reaches verified shelters. Static hosting + client-side ML inference = $0.00.`;
}

async function init() {
  const [wRes, pRes] = await Promise.all([
    fetch("./model-weights.json"),
    fetch("./sample-pets.json"),
  ]);
  weights = await wRes.json();
  samplePets = await pRes.json();

  // Populate presets
  $("petPresetSelect").innerHTML = samplePets
    .map((p) => `<option value="${p.id}">${p.name} — ${p.speciesLabel}, ${p.Age}m (${p.shelterName})</option>`)
    .join("");
  $("petPresetSelect").addEventListener("change", (e) => loadPreset(e.target.value));

  // Tab switching
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // Live form listeners
  ["inName","inType","inAge","inBreed1","inMaturity","inHealth","inVacc","inDeworm","inSteril","inFee","inPhotos","inQty","inDesc"]
    .forEach((id) => $(id).addEventListener("input", updatePlanner));

  $("langSelect").addEventListener("change", (e) => applyLang(e.target.value));
  $("btnDownloadCert").addEventListener("click", downloadCareCertificate);
  $("btnSimulateBot").addEventListener("click", () => {
    const pet = readPetFromForm();
    handleSimulatedPledge(pet, "bot-test", "Bot Burst Test", 15, true);
  });

  $("photoUpload").addEventListener("change", (e) => handlePhotoUpload(e.target.files[0]));
  $("btnSampleBlurry").addEventListener("click", () => drawSyntheticTestPhoto(false));
  $("btnSampleSharp").addEventListener("click", () => drawSyntheticTestPhoto(true));
  $("btnGenAppealCard").addEventListener("click", downloadAppealCard);

  $("btnRunOpt").addEventListener("click", runPortfolioOptimizer);
  ["econMau","econConv","econAvgRM","econServerUsd"].forEach((id) => $(id).addEventListener("input", updateEconomics));

  loadPreset(samplePets[0].id);
  renderPhotoFlags();
  updatePhotoAnalysis();
  runPortfolioOptimizer();
  renderValidationTables();
  updateEconomics();
}

init();
