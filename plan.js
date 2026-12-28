/**
 * PawYield AI — input validation, demo state, action-plan export and unit economics.
 * Pure functions so the browser UI and the Node tests share the same logic.
 * License: MIT
 */
import { predictPetProfile, optimizeSponsorAllocation } from "./inference.js";

/** Allowed ranges for every numeric input in the UI. */
export const FIELD_RULES = {
  inAge: { min: 0, max: 240, integer: true },
  inFee: { min: 0, max: 3000, integer: true },
  inPhotos: { min: 0, max: 30, integer: true },
  inQty: { min: 1, max: 20, integer: true },
  optBudget: { min: 0, max: 50000, integer: true },
  optMaxShare: { min: 15, max: 100, integer: true },
  econMau: { min: 100, max: 100000, integer: true },
  econConv: { min: 0.5, max: 20, integer: false },
  econAvgRM: { min: 10, max: 500, integer: false },
  econServerUsd: { min: 0, max: 20, integer: false },
};

export const DEFAULTS = { optBudget: 600, optMaxShare: 40, econMau: 1000, econConv: 3.5, econAvgRM: 38, econServerUsd: 0.5 };

/** Returns { ok, value } or { ok: false, errorKey, params }. */
export function validateNumber(raw, rule) {
  const text = raw === null || raw === undefined ? "" : String(raw).trim();
  if (text === "") return { ok: false, errorKey: "errRequired", params: {} };
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, errorKey: "errNumber", params: {} };
  if (rule.integer && !Number.isInteger(value)) return { ok: false, errorKey: "errInteger", params: {} };
  if (value < rule.min || value > rule.max) return { ok: false, errorKey: "errRange", params: { min: rule.min, max: rule.max } };
  return { ok: true, value };
}

export function validateFields(values) {
  const errors = {};
  const clean = {};
  for (const [id, raw] of Object.entries(values || {})) {
    const rule = FIELD_RULES[id];
    if (!rule) continue;
    const res = validateNumber(raw, rule);
    if (res.ok) clean[id] = res.value;
    else errors[id] = res;
  }
  return { ok: Object.keys(errors).length === 0, errors, clean };
}

/** A fresh, independent copy of the demo state. Used for start-up and Reset Demo. */
export function createDemoState(pets) {
  return {
    pets: structuredClone(Array.isArray(pets) ? pets : []),
    pledgeHistory: [],
    lastPledge: null,
    defaults: { ...DEFAULTS },
  };
}

/** Full shelter action plan: every pet's risk, care milestones and sponsor allocation. */
export function buildActionPlan(weights, pets, budgetRM = DEFAULTS.optBudget, maxSharePct = DEFAULTS.optMaxShare) {
  const list = Array.isArray(pets) ? pets.filter((p) => p && typeof p === "object") : [];
  const opt = optimizeSponsorAllocation(weights, list, budgetRM, Number(maxSharePct) / 100);
  const allocated = new Map(opt.allocations.map((a) => [a.pet, a.allocatedRM]));
  const rows = list.map((pet) => {
    const r = predictPetProfile(weights, pet);
    return {
      pet_id: String(pet.id ?? ""),
      pet_name: String(pet.name ?? ""),
      shelter: String(pet.shelterName ?? ""),
      species: Number(pet.Type) === 2 ? "Cat" : "Dog",
      age_months: Number(pet.Age) || 0,
      long_stay_risk: Number(r.prob.toFixed(4)),
      urgency: r.care.urgencyTier,
      expected_care_days: r.care.expectedDays,
      goal_rm: r.care.totalGoalRM,
      funded_rm: r.care.fundedRM,
      remaining_gap_rm: r.care.remainingGapRM,
      sponsor_allocation_rm: allocated.get(pet) || 0,
      milestones: r.care.milestones.map((m) => ({ id: m.id, title: m.title, category: m.category, amount_rm: m.amountRM })),
    };
  }).sort((a, b) => b.long_stay_risk - a.long_stay_risk);
  const ds = weights.data_sources || {};
  return {
    plan: "PawYield AI Shelter Action Plan",
    notice: "Simulated sandbox demo. Care costs are planning assumptions. No real payments.",
    model_source: ds.adoption_model || "unknown",
    sponsor_pool: {
      budget_rm: opt.budgetRM,
      max_share_pct: Number(maxSharePct),
      allocated_rm: opt.totalAllocatedRM,
      unallocated_rm: opt.unallocatedRM,
    },
    totals: {
      pets: rows.length,
      goal_rm: rows.reduce((s, r) => s + r.goal_rm, 0),
      funded_rm: rows.reduce((s, r) => s + r.funded_rm, 0),
      remaining_gap_rm: rows.reduce((s, r) => s + r.remaining_gap_rm, 0),
    },
    pets: rows,
  };
}

/** Quote a CSV cell and neutralise spreadsheet formula injection. */
export function csvCell(v) {
  let s = v === null || v === undefined ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** One CSV row per care milestone. */
export function actionPlanToCSV(plan) {
  const cols = ["pet_id", "pet_name", "shelter", "species", "age_months", "long_stay_risk", "urgency", "expected_care_days",
    "goal_rm", "funded_rm", "remaining_gap_rm", "sponsor_allocation_rm", "milestone_id", "milestone", "milestone_category", "milestone_rm"];
  const lines = [cols.join(",")];
  for (const p of plan.pets) {
    for (const m of p.milestones) {
      const row = { ...p, milestone_id: m.id, milestone: m.title, milestone_category: m.category, milestone_rm: m.amount_rm };
      lines.push(cols.map((c) => csvCell(row[c])).join(","));
    }
  }
  return lines.join("\r\n") + "\r\n";
}

export function actionPlanToJSON(plan) {
  return JSON.stringify(plan, null, 2);
}

/** Monthly unit economics. All inputs are planning assumptions. */
export function computeEconomics({ mau, convPct, avgRM, serverUsdPer1k }) {
  const fx = 4.45; // RM per USD planning rate
  const donors = Math.round(mau * (convPct / 100));
  const grossRM = donors * avgRM;
  const paymentFeeRM = donors * (avgRM * 0.02 + 1.0);
  const infraUsd = (mau / 1000) * serverUsdPer1k;
  const netRM = Math.max(0, grossRM - paymentFeeRM - infraUsd * fx);
  return { donors, grossRM, grossUsd: grossRM / fx, paymentFeeRM, infraUsd, netRM, netMarginPct: grossRM > 0 ? (netRM / grossRM) * 100 : 0 };
}
