/**
 * PawYield AI — Zero-Cost Client-Side ML Inference, Care-Gap Planner,
 * Portfolio Allocation Optimizer, and Bot/Abuse Integrity Guard.
 *
 * Runs 100% in browser or Node (<2ms per prediction, $0.00 server cost).
 * Exact mathematical parity with ml/train_and_export.py.
 * License: MIT
 */

export const FEATURE_LABELS = {
  is_dog: "Species (Dog vs Cat)",
  log_age_months: "Age (older pets wait longer)",
  is_senior_24m: "Adult/Senior (24+ months)",
  is_mixed_breed: "Mixed / Kampung Breed",
  maturity_size: "Adult Size",
  fur_length: "Coat Length",
  unvaccinated: "Not Yet Vaccinated",
  undewormed: "Not Yet Dewormed",
  unsterilized: "Not Yet Sterilized",
  health_minor_or_worse: "Medical / Injury Care Needed",
  health_serious: "Serious Vet Care Needed",
  is_group_listing: "Multi-Pet / Bonded Listing",
  has_fee: "Adoption Fee Listed",
  log_fee: "Adoption Fee Amount",
  photo_count_capped: "Number of Profile Photos",
  no_photo: "Zero Photos Uploaded",
  has_video: "Profile Video Included",
  log_desc_len: "Story / Description Detail",
  short_desc: "Very Short Description (<80 chars)",
  dog_x_senior: "Senior Dog Interaction",
};

export function sigmoid(z) {
  const c = Math.max(-35, Math.min(35, z));
  return 1 / (1 + Math.exp(-c));
}

function num(v, fallback = 0) {
  if (v === null || v === undefined || v === "" || typeof v === "boolean" || typeof v === "object") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function extractAdoptionVector(pet) {
  pet = pet && typeof pet === "object" ? pet : {};
  const petType = num(pet.Type, 1);
  const age = Math.max(0, Math.min(240, num(pet.Age, 12)));
  const breed1 = num(pet.Breed1, 307);
  const breed2 = num(pet.Breed2, 0);
  const maturity = Math.max(1, Math.min(4, num(pet.MaturitySize, 2)));
  const fur = Math.max(1, Math.min(3, num(pet.FurLength, 1)));
  const vaccinated = num(pet.Vaccinated, 2);
  const dewormed = num(pet.Dewormed, 2);
  const sterilized = num(pet.Sterilized, 2);
  const health = num(pet.Health, 1);
  const quantity = Math.max(1, Math.min(20, num(pet.Quantity, 1)));
  const fee = Math.max(0, Math.min(3000, num(pet.Fee, 0)));
  const photoAmt = Math.max(0, Math.min(30, num(pet.PhotoAmt, 0)));
  const videoAmt = Math.max(0, Math.min(10, num(pet.VideoAmt, 0)));
  const descLen = typeof pet.Description === "string" ? pet.Description.length : 0;

  const isDog = petType === 1 ? 1 : 0;
  const isSenior = age >= 24 ? 1 : 0;
  const isMixed = breed1 === 307 || breed1 === 266 || breed2 > 0 ? 1 : 0;

  return [
    isDog,
    Math.log1p(age),
    isSenior,
    isMixed,
    maturity,
    fur,
    vaccinated !== 1 ? 1 : 0,
    dewormed !== 1 ? 1 : 0,
    sterilized !== 1 ? 1 : 0,
    health >= 2 ? 1 : 0,
    health === 3 ? 1 : 0,
    quantity > 1 ? 1 : 0,
    fee > 0 ? 1 : 0,
    Math.log1p(fee),
    Math.min(photoAmt, 10),
    photoAmt === 0 ? 1 : 0,
    videoAmt > 0 ? 1 : 0,
    Math.log1p(descLen),
    descLen < 80 ? 1 : 0,
    isDog * isSenior,
  ];
}

export function evalTree(node, vec) {
  let cur = node;
  while (cur && cur.leaf === undefined) {
    cur = vec[cur.f] <= cur.t ? cur.l : cur.r;
  }
  return cur ? cur.leaf : 0;
}

export function predictGBDT(gbdt, vec) {
  let raw = gbdt.init_score;
  for (let i = 0; i < gbdt.trees.length; i++) {
    raw += gbdt.lr * evalTree(gbdt.trees[i], vec);
  }
  return gbdt.task === "binary" ? sigmoid(raw) : raw;
}

export function predictLongStayFromVector(weights, vec) {
  const m1 = weights.model_1_long_stay;
  const lr = m1.logistic;
  let z = lr.intercept;
  const contributions = [];
  for (let i = 0; i < vec.length; i++) {
    const stdVal = (vec[i] - lr.mean[i]) / lr.std[i];
    const contrib = stdVal * lr.coef[i];
    z += contrib;
    contributions.push({
      feature: m1.features[i],
      label: FEATURE_LABELS[m1.features[i]] || m1.features[i],
      value: vec[i],
      contribution: contrib,
    });
  }
  const pLr = sigmoid(z);
  const pGb = predictGBDT(m1.gbdt, vec);
  const prob = m1.blend_weights.logistic * pLr + m1.blend_weights.gbdt * pGb;

  contributions.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return { prob, pLr, pGb, topDrivers: contributions.slice(0, 6) };
}

export function computeCarePlan(pet, probLongStay) {
  pet = pet && typeof pet === "object" ? pet : {};
  probLongStay = Math.max(0, Math.min(1, num(probLongStay, 0)));
  const qty = Math.max(1, Math.min(10, Math.round(num(pet.Quantity, 1))));
  const isDog = num(pet.Type, 1) === 1;
  const maturity = Math.max(1, Math.min(4, num(pet.MaturitySize, 2)));
  const health = Math.max(1, Math.min(3, Math.round(num(pet.Health, 1))));

  // Expected remaining care days scaled by calibrated Long-Stay probability
  const expectedDays = Math.round(14 + probLongStay * 96);
  const dailyFoodRM = (isDog ? 4.5 + maturity * 1.2 : 3.2 + maturity * 0.6) * qty;
  const foodNeedRM = Math.round(expectedDays * dailyFoodRM);

  const milestones = [];
  milestones.push({
    id: "food-week",
    title: "7 Days of Shelter Food & Litter",
    titleBM: "7 Hari Makanan & Pasir Haiwan",
    titleZH: "7天庇护所粮与猫砂",
    amountRM: Math.max(15, Math.round(dailyFoodRM * 7)),
    category: "Nutrition",
  });

  if (num(pet.Vaccinated, 2) !== 1 || num(pet.Dewormed, 2) !== 1) {
    milestones.push({
      id: "vaccine-deworm",
      title: "Vaccination & Deworming Pack",
      titleBM: "Pakej Vaksinasi & Ubat Cacing",
      titleZH: "疫苗与驱虫护理包",
      amountRM: 45 * qty,
      category: "Preventive Care",
    });
  }
  if (num(pet.Sterilized, 2) !== 1) {
    milestones.push({
      id: "sterilize",
      title: "Spay / Neuter Readiness Fund",
      titleBM: "Dana Pemandulan (Spay/Neuter)",
      titleZH: "绝育准备金",
      amountRM: (isDog ? 120 : 80) * qty,
      category: "Adoption Readiness",
    });
  }
  if (health >= 2) {
    milestones.push({
      id: "vet-care",
      title: health === 3 ? "Urgent Vet Treatment & Recovery" : "Minor Vet Check & Medication",
      titleBM: health === 3 ? "Rawatan Veterinar Segera" : "Pemeriksaan & Ubat Veterinar",
      titleZH: health === 3 ? "紧急兽医治疗与康复" : "基础兽医检查与药物",
      amountRM: health === 3 ? 220 : 95,
      category: "Medical",
    });
  }
  // Monthly food buffer for high-risk long-stay pets
  if (probLongStay >= 0.55) {
    milestones.push({
      id: "monthly-care",
      title: "30-Day Long-Stay Care Shield",
      titleBM: "Perisai Penjagaan 30 Hari",
      titleZH: "30天长期照护保障",
      amountRM: Math.min(280, Math.max(60, Math.round(dailyFoodRM * 25))),
      category: "Long-Stay Buffer",
    });
  }

  const totalGoalRM = milestones.reduce((s, m) => s + m.amountRM, 0);
  const fundedRM = Math.max(0, num(pet.fundedRM, 0));
  const remainingGapRM = Math.max(0, totalGoalRM - fundedRM);

  let urgencyTier = "Fast-Track";
  if (probLongStay >= 0.72 || health === 3) urgencyTier = "Critical";
  else if (probLongStay >= 0.55 || health === 2) urgencyTier = "High";
  else if (probLongStay >= 0.38) urgencyTier = "Moderate";

  return {
    expectedDays,
    foodNeedRM,
    milestones,
    totalGoalRM,
    fundedRM,
    remainingGapRM,
    urgencyTier,
  };
}

export function predictPetProfile(weights, pet) {
  const vec = extractAdoptionVector(pet);
  const pred = predictLongStayFromVector(weights, vec);
  const care = computeCarePlan(pet, pred.prob);
  return { ...pred, care, vector: vec };
}

export function extractPawVector(flagsObj, flagColumns) {
  flagsObj = flagsObj && typeof flagsObj === "object" ? flagsObj : {};
  const base = flagColumns.map((col) => (num(flagsObj[col], 0) > 0 ? 1 : 0));
  const idx = (name) => flagColumns.indexOf(name);
  const eyes = base[idx("Eyes")];
  const near = base[idx("Near")];
  const blur = base[idx("Blur")];
  const collage = base[idx("Collage")];
  const occlusion = base[idx("Occlusion")];
  const info = base[idx("Info")];
  const eyesNearSharp = eyes * near * (1 - blur);
  const clutterCount = collage + occlusion + info + blur;
  return [...base, eyesNearSharp, clutterCount];
}

export function predictPawpularityFromVector(weights, vec) {
  const m2 = weights.model_2_pawpularity;
  const r = m2.ridge;
  let yRidge = r.intercept;
  for (let i = 0; i < vec.length; i++) {
    yRidge += ((vec[i] - r.mean[i]) / r.std[i]) * r.coef[i];
  }
  const clippedRidge = Math.max(1, Math.min(100, yRidge));
  const clippedGb = Math.max(1, Math.min(100, predictGBDT(m2.gbdt, vec)));
  const score = m2.blend_weights.ridge * clippedRidge + m2.blend_weights.gbdt * clippedGb;
  return { score: Math.max(1, Math.min(100, score)), ridge: clippedRidge, gbdt: clippedGb };
}

export function analyzePhotoCounterfactuals(weights, flagsObj) {
  const cols = weights.model_2_pawpularity.flag_columns;
  const baseVec = extractPawVector(flagsObj, cols);
  const baseRes = predictPawpularityFromVector(weights, baseVec);

  const fixes = [
    { key: "Blur", target: 0, tipKey: "tipBlur", tip: "Retake in bright daylight / tap to lock focus (remove motion blur)" },
    { key: "Eyes", target: 1, tipKey: "tipEyes", tip: "Capture clear eye contact at the pet's eye level" },
    { key: "Near", target: 1, tipKey: "tipNear", tip: "Step closer so the pet fills 50–70% of the frame" },
    { key: "Subject Focus", target: 1, tipKey: "tipFocus", tip: "Place the pet against a clean, uncluttered background" },
    { key: "Occlusion", target: 0, tipKey: "tipOcclusion", tip: "Remove cage bars or objects blocking the pet's face" },
    { key: "Collage", target: 0, tipKey: "tipCollage", tip: "Use one strong single portrait instead of a multi-photo collage" },
    { key: "Info", target: 0, tipKey: "tipInfo", tip: "Remove overlaid text/watermarks from the main thumbnail" },
  ];

  const recommendations = [];
  for (const fx of fixes) {
    const curVal = num(flagsObj?.[fx.key], 0) > 0 ? 1 : 0;
    if (curVal !== fx.target) {
      const nextFlags = { ...(flagsObj || {}), [fx.key]: fx.target };
      const nextScore = predictPawpularityFromVector(weights, extractPawVector(nextFlags, cols)).score;
      const delta = nextScore - baseRes.score;
      if (delta > 0.3) {
        recommendations.push({
          flag: fx.key,
          tipKey: fx.tipKey,
          tip: fx.tip,
          upliftPoints: Number(delta.toFixed(1)),
          projectedScore: Number(nextScore.toFixed(1)),
        });
      }
    }
  }
  recommendations.sort((a, b) => b.upliftPoints - a.upliftPoints);
  return { ...baseRes, recommendations };
}

/**
 * Constrained Retail-Planning Portfolio Optimizer for Sponsor Matching Pools.
 * Allocates a sponsor budget across shelter pets to maximize urgency-weighted
 * care-gap closure while preventing over-funding of any single viral pet.
 */
export const MAX_BUDGET_RM = 1_000_000;

export function optimizeSponsorAllocation(weights, pets, budgetRM, maxSharePerPet = 0.45) {
  const safeBudget = Math.floor(Math.max(0, Math.min(MAX_BUDGET_RM, num(budgetRM, 0))));
  const list = Array.isArray(pets) ? pets.filter((p) => p && typeof p === "object") : [];
  const scored = list
    .map((pet) => {
      const pred = predictPetProfile(weights, pet);
      const health = num(pet.Health, 1);
      const priorityWeight =
        pred.prob * (health === 3 ? 1.6 : health === 2 ? 1.25 : 1.0) * (num(pet.PhotoAmt, 0) <= 0 ? 1.15 : 1.0);
      return {
        pet,
        prob: pred.prob,
        urgencyTier: pred.care.urgencyTier,
        remainingGapRM: pred.care.remainingGapRM,
        totalGoalRM: pred.care.totalGoalRM,
        priorityWeight,
        allocatedRM: 0,
      };
    })
    .filter((item) => item.remainingGapRM > 0)
    .sort((a, b) => b.priorityWeight - a.priorityWeight);

  let remaining = Math.floor(safeBudget);
  const perPetCap = Math.floor(safeBudget * Math.max(0.15, Math.min(1, num(maxSharePerPet, 0.45))));

  // Greedy marginal-impact pass with milestone cap + cascade to next urgent pet
  for (const item of scored) {
    if (remaining <= 0) break;
    const alloc = Math.min(item.remainingGapRM, perPetCap, remaining);
    item.allocatedRM = Math.floor(alloc);
    remaining -= item.allocatedRM;
  }

  // The per-pet cap is never exceeded; any leftover budget is reported as unallocated.

  const totalAllocatedRM = scored.reduce((s, x) => s + x.allocatedRM, 0);
  const petsFullyFunded = scored.filter((x) => x.allocatedRM >= x.remainingGapRM).length;
  return {
    budgetRM: safeBudget,
    totalAllocatedRM,
    unallocatedRM: Math.max(0, safeBudget - totalAllocatedRM),
    petsFunded: scored.filter((x) => x.allocatedRM > 0).length,
    petsFullyFunded,
    allocations: scored,
  };
}

/**
 * Practical Bot & Abuse Integrity Guard for digital pledges & community engagement.
 */
export function evaluatePledgeIntegrity(event, history = []) {
  event = event && typeof event === "object" ? event : {};
  history = Array.isArray(history) ? history.filter((h) => h && typeof h === "object") : [];
  const flags = [];
  const flagKeys = [];
  let riskScore = 0;
  const add = (key, text, points) => { flagKeys.push(key); flags.push(text); riskScore += points; };

  if (event.honeypot && String(event.honeypot).trim().length > 0) {
    add("flagHoneypot", "Honeypot field filled (automated bot submission)", 90);
  }
  if (num(event.formFillMs, 5000) < 800) {
    add("flagSpeed", "Sub-800ms submission speed (scripted click burst)", 45);
  }
  const amount = num(event.amountRM, 0);
  if (amount <= 0 || amount > 5000) {
    add("flagAmount", "Out-of-bounds pledge amount (must be RM1–RM5,000)", 60);
  }
  if (event.shelterVerified !== true) {
    add("flagShelter", "Unverified shelter ID blocked (only verified shelters receive payouts)", 80);
  }

  const now = num(event.timestampMs, Date.now());
  const recent60s = history.filter((h) => now - num(h.timestampMs, 0) <= 60_000);
  if (recent60s.length >= 3) {
    add("flagVelocity", "Velocity limit exceeded (3 pledges already within 60 seconds)", 55);
  }
  const duplicate = recent60s.find(
    (h) => h.petId === event.petId && num(h.amountRM, -1) === amount && h.milestoneId === event.milestoneId
  );
  if (duplicate) {
    add("flagDuplicate", "Duplicate pledge fingerprint detected within 60s", 40);
  }

  const blocked = riskScore >= 50;
  return {
    allowed: !blocked,
    riskScore: Math.min(100, riskScore),
    status: blocked ? "BLOCKED" : riskScore > 0 ? "REVIEW" : "VERIFIED",
    flags,
    flagKeys,
  };
}
