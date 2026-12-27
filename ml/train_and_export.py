#!/usr/bin/env python3
"""
PawYield AI — End-to-End Reproducible ML Pipeline for PetFinder.my - AI Fur Good (Kaggle 2027)

Auto-detects official Kaggle competition data at /kaggle/input/petfinder-ai-fur-good/ when run on Kaggle.
When run locally without Kaggle data, uses a clearly documented synthetic PetFinder-schema dataset
(zero real/private PII, zero scraped data) so the full training, 5-fold CV, calibration, error analysis,
and client-side JSON weight export pipeline can be verified end-to-end.

License: MIT
"""

from __future__ import annotations

import json
import math
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd

SEED = 42
# Works both as a script and inside a Jupyter/Kaggle notebook (where __file__ is undefined).
ROOT = Path(__file__).resolve().parent.parent if "__file__" in globals() else Path.cwd()
APP_DIR = ROOT / "app"
ML_DIR = ROOT / "ml"

# ---------------------------------------------------------------------------
# 1. Data Loading (Official Kaggle input if present, else documented synthetic)
# ---------------------------------------------------------------------------

def detect_kaggle_paths() -> Tuple[Path | None, Path | None]:
    candidates_adopt = [
        Path("/kaggle/input/petfinder-ai-fur-good/petfinder-adoption-prediction/train/train.csv"),
        Path("/kaggle/input/petfinder-adoption-prediction/train/train.csv"),
    ]
    candidates_paw = [
        Path("/kaggle/input/petfinder-ai-fur-good/petfinder-pawpularity-score/train.csv"),
        Path("/kaggle/input/petfinder-pawpularity-score/train.csv"),
    ]
    adopt = next((p for p in candidates_adopt if p.exists()), None)
    paw = next((p for p in candidates_paw if p.exists()), None)
    # Kaggle sometimes mounts competitions under /kaggle/input/competitions/<slug>/.
    kaggle_input = Path("/kaggle/input")
    if kaggle_input.exists() and (adopt is None or paw is None):
        for csv in kaggle_input.rglob("train.csv"):
            header = csv.open(encoding="utf-8", errors="ignore").readline()
            if adopt is None and "AdoptionSpeed" in header:
                adopt = csv
            elif paw is None and "Pawpularity" in header:
                paw = csv
    if kaggle_input.exists() and (adopt is None or paw is None):
        raise FileNotFoundError("Attach the petfinder-ai-fur-good competition data to this notebook before running.")
    return adopt, paw


def generate_synthetic_adoption_data(n: int = 14993, seed: int = SEED) -> pd.DataFrame:
    """
    Generate a synthetic dataset with the column names of PetFinder.my Adoption Prediction
    (14,993 rows). Distributions and effects are hand-set assumptions, not measured from Kaggle data.
    Used ONLY for local verification when /kaggle/input/ is not mounted.
    """
    rng = np.random.default_rng(seed)
    pet_type = rng.choice([1, 2], size=n, p=[0.54, 0.46])  # 1=Dog, 2=Cat
    # Age in months (skewed toward kittens/puppies with long tail of adults/seniors)
    age = np.round(np.exp(rng.normal(1.65, 1.15, size=n))).astype(int)
    age = np.clip(age, 0, 180)
    breed1 = rng.choice([307, 266, 265, 299, 264, 292, 100], size=n, p=[0.40, 0.24, 0.10, 0.06, 0.05, 0.05, 0.10])
    breed2 = np.where(rng.random(n) < 0.35, rng.choice([307, 266, 0], size=n, p=[0.5, 0.3, 0.2]), 0)
    gender = rng.choice([1, 2, 3], size=n, p=[0.37, 0.49, 0.14])
    maturity = rng.choice([1, 2, 3, 4], size=n, p=[0.23, 0.68, 0.08, 0.01])
    fur = rng.choice([1, 2, 3], size=n, p=[0.59, 0.36, 0.05])
    vaccinated = rng.choice([1, 2, 3], size=n, p=[0.39, 0.48, 0.13])  # 1=Yes, 2=No, 3=Not Sure
    dewormed = rng.choice([1, 2, 3], size=n, p=[0.56, 0.32, 0.12])
    sterilized = rng.choice([1, 2, 3], size=n, p=[0.21, 0.67, 0.12])
    health = rng.choice([1, 2, 3], size=n, p=[0.96, 0.036, 0.004])  # 1=Healthy, 2=Minor, 3=Serious
    quantity = rng.choice([1, 2, 3, 4, 5], size=n, p=[0.77, 0.11, 0.05, 0.04, 0.03])
    fee = np.where(rng.random(n) < 0.84, 0, rng.choice([20, 50, 100, 150, 200, 300], size=n))
    photo_amt = np.clip(rng.poisson(3.6, size=n), 0, 20)
    video_amt = np.where(rng.random(n) < 0.04, 1, 0)
    desc_len = np.clip(np.round(np.exp(rng.normal(5.3, 0.85, size=n))).astype(int), 0, 2500)

    # Structural log-odds for Long-Stay (AdoptionSpeed >= 3: >30 days or not adopted after 100 days)
    is_mixed = ((breed1 == 307) | (breed1 == 266) | (breed2 > 0)).astype(float)
    is_dog = (pet_type == 1).astype(float)
    log_age = np.log1p(age)
    no_photo = (photo_amt == 0).astype(float)
    few_photos = (photo_amt <= 1).astype(float)
    has_health_issue = (health >= 2).astype(float)
    serious_health = (health == 3).astype(float)
    unvaccinated = (vaccinated != 1).astype(float)
    unsterilized = (sterilized != 1).astype(float)
    has_fee = (fee > 0).astype(float)
    short_desc = (desc_len < 80).astype(float)

    logit = (
        -0.85
        + 0.42 * log_age
        + 0.48 * is_mixed
        + 0.22 * is_dog
        + 0.95 * no_photo
        + 0.35 * few_photos
        - 0.11 * np.minimum(photo_amt, 8)
        + 0.72 * has_health_issue
        + 0.85 * serious_health
        + 0.28 * unvaccinated
        + 0.18 * unsterilized
        + 0.24 * has_fee
        + 0.26 * short_desc
        - 0.14 * np.log1p(desc_len / 100.0)
        + 0.16 * (maturity >= 3).astype(float)
        + 0.12 * (quantity > 1).astype(float)
        + 0.20 * (is_dog * (age >= 24).astype(float))
        + rng.normal(0.0, 0.55, size=n)
    )
    prob_long_stay = 1.0 / (1.0 + np.exp(-logit))
    long_stay = (rng.random(n) < prob_long_stay).astype(int)
    # Map to 0..4 AdoptionSpeed roughly consistent with long_stay
    speed = np.where(
        long_stay == 1,
        rng.choice([3, 4], size=n, p=[0.44, 0.56]),
        rng.choice([0, 1, 2], size=n, p=[0.06, 0.42, 0.52]),
    )
    descriptions = [
        " ".join(["rescue"] * max(0, int(dl // 7))) for dl in desc_len
    ]
    return pd.DataFrame({
        "Type": pet_type,
        "Age": age,
        "Breed1": breed1,
        "Breed2": breed2,
        "Gender": gender,
        "MaturitySize": maturity,
        "FurLength": fur,
        "Vaccinated": vaccinated,
        "Dewormed": dewormed,
        "Sterilized": sterilized,
        "Health": health,
        "Quantity": quantity,
        "Fee": fee,
        "PhotoAmt": photo_amt,
        "VideoAmt": video_amt,
        "Description": descriptions,
        "AdoptionSpeed": speed,
    })


def generate_synthetic_pawpularity_data(n: int = 9912, seed: int = SEED + 1) -> pd.DataFrame:
    """
    Generate a realistic synthetic dataset matching the exact schema of PetFinder.my Pawpularity
    Contest (9,912 photo records, 12 binary composition flags + Pawpularity 1..100).
    Used ONLY for local verification when /kaggle/input/ is not mounted.
    """
    rng = np.random.default_rng(seed)
    flags = {
        "Subject Focus": (rng.random(n) < 0.03).astype(int),
        "Eyes": (rng.random(n) < 0.77).astype(int),
        "Face": (rng.random(n) < 0.90).astype(int),
        "Near": (rng.random(n) < 0.86).astype(int),
        "Action": (rng.random(n) < 0.01).astype(int),
        "Accessory": (rng.random(n) < 0.07).astype(int),
        "Group": (rng.random(n) < 0.13).astype(int),
        "Collage": (rng.random(n) < 0.05).astype(int),
        "Human": (rng.random(n) < 0.17).astype(int),
        "Occlusion": (rng.random(n) < 0.17).astype(int),
        "Info": (rng.random(n) < 0.06).astype(int),
        "Blur": (rng.random(n) < 0.07).astype(int),
    }
    df = pd.DataFrame(flags)
    # Realistic modest signal (Pawpularity is notoriously noisy; honest R2 / RMSE matters!)
    score = (
        34.5
        + 4.8 * df["Subject Focus"]
        + 5.2 * df["Eyes"]
        + 4.6 * df["Face"]
        + 3.1 * df["Near"]
        + 2.4 * df["Action"]
        + 3.8 * df["Accessory"]
        + 2.1 * df["Group"]
        - 3.4 * df["Collage"]
        - 1.8 * df["Human"]
        - 4.2 * df["Occlusion"]
        - 4.5 * df["Info"]
        - 7.6 * df["Blur"]
        + 2.9 * (df["Eyes"] * df["Near"] * (1 - df["Blur"]))
        + rng.normal(0.0, 18.2, size=n)
    )
    df["Pawpularity"] = np.clip(np.round(score), 1, 100).astype(float)
    return df


# ---------------------------------------------------------------------------
# 2. Feature Engineering (Shared exact contract with browser inference.js)
# ---------------------------------------------------------------------------

ADOPT_FEATURES = [
    "is_dog",
    "log_age_months",
    "is_senior_24m",
    "is_mixed_breed",
    "maturity_size",
    "fur_length",
    "unvaccinated",
    "undewormed",
    "unsterilized",
    "health_minor_or_worse",
    "health_serious",
    "is_group_listing",
    "has_fee",
    "log_fee",
    "photo_count_capped",
    "no_photo",
    "has_video",
    "log_desc_len",
    "short_desc",
    "dog_x_senior",
]

PAW_FLAG_COLS = [
    "Subject Focus",
    "Eyes",
    "Face",
    "Near",
    "Action",
    "Accessory",
    "Group",
    "Collage",
    "Human",
    "Occlusion",
    "Info",
    "Blur",
]

PAW_FEATURES = PAW_FLAG_COLS + ["eyes_near_sharp", "clutter_count"]


def extract_adoption_features(df: pd.DataFrame) -> np.ndarray:
    pet_type = pd.to_numeric(df["Type"], errors="coerce").fillna(1).to_numpy(dtype=float)
    age = np.clip(pd.to_numeric(df["Age"], errors="coerce").fillna(12).to_numpy(dtype=float), 0, 240)
    breed1 = pd.to_numeric(df["Breed1"], errors="coerce").fillna(307).to_numpy(dtype=float)
    breed2 = pd.to_numeric(df["Breed2"], errors="coerce").fillna(0).to_numpy(dtype=float)
    maturity = np.clip(pd.to_numeric(df["MaturitySize"], errors="coerce").fillna(2).to_numpy(dtype=float), 1, 4)
    fur = np.clip(pd.to_numeric(df["FurLength"], errors="coerce").fillna(1).to_numpy(dtype=float), 1, 3)
    vaccinated = pd.to_numeric(df["Vaccinated"], errors="coerce").fillna(2).to_numpy(dtype=float)
    dewormed = pd.to_numeric(df["Dewormed"], errors="coerce").fillna(2).to_numpy(dtype=float)
    sterilized = pd.to_numeric(df["Sterilized"], errors="coerce").fillna(2).to_numpy(dtype=float)
    health = pd.to_numeric(df["Health"], errors="coerce").fillna(1).to_numpy(dtype=float)
    quantity = np.clip(pd.to_numeric(df["Quantity"], errors="coerce").fillna(1).to_numpy(dtype=float), 1, 20)
    fee = np.clip(pd.to_numeric(df["Fee"], errors="coerce").fillna(0).to_numpy(dtype=float), 0, 3000)
    photo_amt = np.clip(pd.to_numeric(df["PhotoAmt"], errors="coerce").fillna(0).to_numpy(dtype=float), 0, 30)
    video_amt = np.clip(pd.to_numeric(df["VideoAmt"], errors="coerce").fillna(0).to_numpy(dtype=float), 0, 10)
    desc_len = df["Description"].fillna("").astype(str).str.len().to_numpy(dtype=float)

    is_dog = (pet_type == 1).astype(float)
    is_senior = (age >= 24).astype(float)
    is_mixed = ((breed1 == 307) | (breed1 == 266) | (breed2 > 0)).astype(float)

    return np.column_stack([
        is_dog,
        np.log1p(age),
        is_senior,
        is_mixed,
        maturity,
        fur,
        (vaccinated != 1).astype(float),
        (dewormed != 1).astype(float),
        (sterilized != 1).astype(float),
        (health >= 2).astype(float),
        (health == 3).astype(float),
        (quantity > 1).astype(float),
        (fee > 0).astype(float),
        np.log1p(fee),
        np.minimum(photo_amt, 10.0),
        (photo_amt == 0).astype(float),
        (video_amt > 0).astype(float),
        np.log1p(desc_len),
        (desc_len < 80).astype(float),
        is_dog * is_senior,
    ])


def extract_paw_features(df: pd.DataFrame) -> np.ndarray:
    cols = [pd.to_numeric(df[c], errors="coerce").fillna(0).to_numpy(dtype=float) for c in PAW_FLAG_COLS]
    base = np.column_stack(cols)
    eyes = base[:, PAW_FLAG_COLS.index("Eyes")]
    near = base[:, PAW_FLAG_COLS.index("Near")]
    blur = base[:, PAW_FLAG_COLS.index("Blur")]
    collage = base[:, PAW_FLAG_COLS.index("Collage")]
    occlusion = base[:, PAW_FLAG_COLS.index("Occlusion")]
    info = base[:, PAW_FLAG_COLS.index("Info")]
    eyes_near_sharp = eyes * near * (1.0 - blur)
    clutter_count = collage + occlusion + info + blur
    return np.column_stack([base, eyes_near_sharp, clutter_count])


# ---------------------------------------------------------------------------
# 3. Pure-NumPy Models & Metrics (Zero heavy dependencies, exact JS parity)
# ---------------------------------------------------------------------------

def sigmoid(z: np.ndarray) -> np.ndarray:
    z = np.clip(z, -35.0, 35.0)
    return 1.0 / (1.0 + np.exp(-z))


def fit_logistic_l2(X: np.ndarray, y: np.ndarray, l2: float = 1.0, max_iter: int = 35) -> Tuple[np.ndarray, float, np.ndarray, np.ndarray]:
    """IRLS (Newton-Raphson) L2-regularized Logistic Regression with feature standardization."""
    mean = X.mean(axis=0)
    std = X.std(axis=0)
    std = np.where(std < 1e-8, 1.0, std)
    Xs = (X - mean) / std
    n, d = Xs.shape
    Xb = np.column_stack([np.ones(n), Xs])
    w = np.zeros(d + 1)
    reg = np.diag([0.0] + [l2] * d)

    for _ in range(max_iter):
        p = sigmoid(Xb @ w)
        W = np.clip(p * (1.0 - p), 1e-6, 0.25)
        grad = Xb.T @ (p - y) + reg @ w
        H = (Xb.T * W) @ Xb + reg
        step = np.linalg.solve(H, grad)
        w -= step
        if np.max(np.abs(step)) < 1e-7:
            break

    return w[1:], float(w[0]), mean, std


def predict_logistic(X: np.ndarray, coef: np.ndarray, intercept: float, mean: np.ndarray, std: np.ndarray) -> np.ndarray:
    Xs = (X - mean) / std
    return sigmoid(Xs @ coef + intercept)


def fit_ridge(X: np.ndarray, y: np.ndarray, alpha: float = 5.0) -> Tuple[np.ndarray, float, np.ndarray, np.ndarray]:
    mean = X.mean(axis=0)
    std = X.std(axis=0)
    std = np.where(std < 1e-8, 1.0, std)
    Xs = (X - mean) / std
    n, d = Xs.shape
    Xb = np.column_stack([np.ones(n), Xs])
    reg = np.diag([0.0] + [alpha] * d)
    w = np.linalg.solve(Xb.T @ Xb + reg, Xb.T @ y)
    return w[1:], float(w[0]), mean, std


def predict_ridge(X: np.ndarray, coef: np.ndarray, intercept: float, mean: np.ndarray, std: np.ndarray) -> np.ndarray:
    Xs = (X - mean) / std
    return Xs @ coef + intercept


class CompactGBDT:
    """
    Lightweight depth-2 Gradient Boosted Decision Tree (binary logloss or MSE)
    that exports directly to compact JSON for <1ms browser-side inference.
    """
    def __init__(self, task: str = "binary", n_estimators: int = 45, lr: float = 0.08, min_leaf: int = 40):
        self.task = task
        self.n_estimators = n_estimators
        self.lr = lr
        self.min_leaf = min_leaf
        self.init_score = 0.0
        self.trees: List[Dict[str, Any]] = []

    def _best_split(self, X: np.ndarray, grad: np.ndarray, hess: np.ndarray, l2: float = 5.0) -> Dict[str, Any]:
        n, d = X.shape
        total_g = grad.sum()
        total_h = hess.sum()
        base_gain = (total_g ** 2) / (total_h + l2)
        best = {"gain": 0.0, "feat": -1, "thresh": 0.0, "left_mask": None}

        for j in range(d):
            col = X[:, j]
            uniq = np.unique(col)
            if len(uniq) <= 1:
                continue
            if len(uniq) > 12:
                thresholds = np.quantile(col, np.linspace(0.1, 0.9, 9))
                thresholds = np.unique(thresholds)
            else:
                thresholds = (uniq[:-1] + uniq[1:]) / 2.0

            for t in thresholds:
                left = col <= t
                nl = int(left.sum())
                nr = n - nl
                if nl < self.min_leaf or nr < self.min_leaf:
                    continue
                gl = grad[left].sum()
                hl = hess[left].sum()
                gr = total_g - gl
                hr = total_h - hl
                gain = (gl * gl) / (hl + l2) + (gr * gr) / (hr + l2) - base_gain
                if gain > best["gain"]:
                    best = {"gain": float(gain), "feat": int(j), "thresh": float(t), "left_mask": left}
        return best

    def _build_node(self, X: np.ndarray, grad: np.ndarray, hess: np.ndarray, depth: int, max_depth: int = 2, l2: float = 5.0) -> Dict[str, Any]:
        leaf_val = float(-grad.sum() / (hess.sum() + l2))
        if depth >= max_depth or len(grad) < 2 * self.min_leaf:
            return {"leaf": round(leaf_val, 5)}
        split = self._best_split(X, grad, hess, l2=l2)
        if split["feat"] == -1 or split["gain"] <= 1e-5:
            return {"leaf": round(leaf_val, 5)}
        lm = split["left_mask"]
        rm = ~lm
        return {
            "f": split["feat"],
            "t": round(split["thresh"], 5),
            "l": self._build_node(X[lm], grad[lm], hess[lm], depth + 1, max_depth, l2),
            "r": self._build_node(X[rm], grad[rm], hess[rm], depth + 1, max_depth, l2),
        }

    def _eval_node(self, node: Dict[str, Any], X: np.ndarray) -> np.ndarray:
        if "leaf" in node:
            return np.full(len(X), node["leaf"], dtype=float)
        out = np.empty(len(X), dtype=float)
        mask = X[:, node["f"]] <= node["t"]
        if mask.any():
            out[mask] = self._eval_node(node["l"], X[mask])
        if (~mask).any():
            out[~mask] = self._eval_node(node["r"], X[~mask])
        return out

    def fit(self, X: np.ndarray, y: np.ndarray) -> "CompactGBDT":
        if self.task == "binary":
            p0 = float(np.clip(y.mean(), 1e-4, 1 - 1e-4))
            self.init_score = math.log(p0 / (1.0 - p0))
        else:
            self.init_score = float(y.mean())

        raw = np.full(len(y), self.init_score, dtype=float)
        self.trees = []
        for _ in range(self.n_estimators):
            if self.task == "binary":
                p = sigmoid(raw)
                grad = p - y
                hess = np.clip(p * (1.0 - p), 1e-4, 0.25)
            else:
                grad = raw - y
                hess = np.ones_like(y)
            tree = self._build_node(X, grad, hess, depth=0, max_depth=2)
            self.trees.append(tree)
            raw += self.lr * self._eval_node(tree, X)
        return self

    def predict(self, X: np.ndarray) -> np.ndarray:
        raw = np.full(len(X), self.init_score, dtype=float)
        for tree in self.trees:
            raw += self.lr * self._eval_node(tree, X)
        return sigmoid(raw) if self.task == "binary" else raw

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task": self.task,
            "lr": self.lr,
            "init_score": round(self.init_score, 6),
            "trees": self.trees,
        }


# ---------------------------------------------------------------------------
# 4. Evaluation Metrics (Pure NumPy)
# ---------------------------------------------------------------------------

def roc_auc_score_np(y_true: np.ndarray, y_score: np.ndarray) -> float:
    order = np.argsort(y_score)
    y_sorted = y_true[order]
    n_pos = int(y_true.sum())
    n_neg = len(y_true) - n_pos
    if n_pos == 0 or n_neg == 0:
        return 0.5
    ranks = np.arange(1, len(y_true) + 1, dtype=float)
    # Handle ties with average rank
    _, inv, counts = np.unique(y_score[order], return_inverse=True, return_counts=True)
    cum = np.cumsum(counts)
    avg_ranks = (cum - counts + 1 + cum) / 2.0
    ranks = avg_ranks[inv]
    return float((ranks[y_sorted == 1].sum() - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg))


def log_loss_np(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    p = np.clip(y_prob, 1e-7, 1 - 1e-7)
    return float(-np.mean(y_true * np.log(p) + (1 - y_true) * np.log(1 - p)))


def brier_score_np(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    return float(np.mean((y_prob - y_true) ** 2))


def ece_score_np(y_true: np.ndarray, y_prob: np.ndarray, n_bins: int = 10) -> float:
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        mask = (y_prob >= bins[i]) & (y_prob < bins[i + 1] if i < n_bins - 1 else y_prob <= bins[i + 1])
        if mask.any():
            ece += (mask.mean()) * abs(y_true[mask].mean() - y_prob[mask].mean())
    return float(ece)


def top_decile_lift(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    k = max(1, int(0.10 * len(y_true)))
    top_idx = np.argsort(y_prob)[-k:]
    return float(y_true[top_idx].mean() / max(y_true.mean(), 1e-6))


def rmse_np(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.sqrt(np.mean((y_true - y_pred) ** 2)))


def mae_np(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.mean(np.abs(y_true - y_pred)))


def r2_np(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    ss_res = float(np.sum((y_true - y_pred) ** 2))
    ss_tot = float(np.sum((y_true - y_true.mean()) ** 2))
    return 1.0 - ss_res / max(ss_tot, 1e-9)


def stratified_kfold_indices(y: np.ndarray, k: int = 5, seed: int = SEED) -> List[Tuple[np.ndarray, np.ndarray]]:
    rng = np.random.default_rng(seed)
    pos = np.where(y == 1)[0]
    neg = np.where(y == 0)[0]
    rng.shuffle(pos)
    rng.shuffle(neg)
    pos_folds = np.array_split(pos, k)
    neg_folds = np.array_split(neg, k)
    folds = []
    for i in range(k):
        val = np.concatenate([pos_folds[i], neg_folds[i]])
        train = np.setdiff1d(np.arange(len(y)), val, assume_unique=True)
        folds.append((train, val))
    return folds


def kfold_indices(n: int, k: int = 5, seed: int = SEED) -> List[Tuple[np.ndarray, np.ndarray]]:
    rng = np.random.default_rng(seed)
    idx = np.arange(n)
    rng.shuffle(idx)
    splits = np.array_split(idx, k)
    return [(np.setdiff1d(idx, splits[i], assume_unique=True), splits[i]) for i in range(k)]


# ---------------------------------------------------------------------------
# 5. Main Training, 5-Fold CV, Subgroup Analysis & Export
# ---------------------------------------------------------------------------

def main() -> None:
    t0 = time.time()
    adopt_path, paw_path = detect_kaggle_paths()

    if adopt_path is not None:
        adopt_df = pd.read_csv(adopt_path)
        adopt_source = f"official_kaggle:{adopt_path}"
    else:
        adopt_df = generate_synthetic_adoption_data(14993, SEED)
        adopt_source = "synthetic_petfinder_schema_local_verification"

    if paw_path is not None:
        paw_df = pd.read_csv(paw_path)
        paw_source = f"official_kaggle:{paw_path}"
    else:
        paw_df = generate_synthetic_pawpularity_data(9912, SEED + 1)
        paw_source = "synthetic_pawpularity_schema_local_verification"

    # --- Task 1: Long-Stay Risk (AdoptionSpeed >= 3) ---
    X_adopt = extract_adoption_features(adopt_df)
    y_adopt = (pd.to_numeric(adopt_df["AdoptionSpeed"], errors="coerce").fillna(2).to_numpy() >= 3).astype(int)

    folds_a = stratified_kfold_indices(y_adopt, k=5, seed=SEED)
    oof_dummy = np.zeros(len(y_adopt))
    oof_heur = np.zeros(len(y_adopt))
    oof_lr = np.zeros(len(y_adopt))
    oof_gbdt = np.zeros(len(y_adopt))
    oof_ens = np.zeros(len(y_adopt))

    for tr, va in folds_a:
        oof_dummy[va] = y_adopt[tr].mean()
        # Simple heuristic baseline: age + no_photo + health_issue
        raw_h = 0.35 * X_adopt[va, 1] + 0.8 * X_adopt[va, 15] + 0.6 * X_adopt[va, 9] - 1.0
        oof_heur[va] = sigmoid(raw_h)

        coef, b, mu, sd = fit_logistic_l2(X_adopt[tr], y_adopt[tr], l2=2.0)
        p_lr = predict_logistic(X_adopt[va], coef, b, mu, sd)
        oof_lr[va] = p_lr

        gbdt = CompactGBDT(task="binary", n_estimators=40, lr=0.08, min_leaf=50).fit(X_adopt[tr], y_adopt[tr])
        p_gb = gbdt.predict(X_adopt[va])
        oof_gbdt[va] = p_gb
        oof_ens[va] = 0.55 * p_lr + 0.45 * p_gb

    def cls_metrics(y_t: np.ndarray, y_p: np.ndarray) -> Dict[str, float]:
        return {
            "roc_auc": round(roc_auc_score_np(y_t, y_p), 4),
            "log_loss": round(log_loss_np(y_t, y_p), 4),
            "brier_score": round(brier_score_np(y_t, y_p), 4),
            "calibration_ece": round(ece_score_np(y_t, y_p), 4),
            "top_decile_lift": round(top_decile_lift(y_t, y_p), 3),
        }

    adopt_cv = {
        "dummy_majority": cls_metrics(y_adopt, oof_dummy),
        "heuristic_age_photo_health": cls_metrics(y_adopt, oof_heur),
        "logistic_l2": cls_metrics(y_adopt, oof_lr),
        "compact_gbdt": cls_metrics(y_adopt, oof_gbdt),
        "blend_55lr_45gbdt": cls_metrics(y_adopt, oof_ens),
    }

    # Subgroup / Error Analysis for Model 1
    subgroups = {
        "dogs": X_adopt[:, 0] == 1,
        "cats": X_adopt[:, 0] == 0,
        "young_under_12m": adopt_df["Age"].to_numpy() < 12,
        "adult_senior_24m_plus": adopt_df["Age"].to_numpy() >= 24,
        "medical_needs": X_adopt[:, 9] == 1,
        "zero_photos": X_adopt[:, 15] == 1,
    }
    adopt_subgroups = {}
    for name, mask in subgroups.items():
        if mask.sum() >= 20:
            adopt_subgroups[name] = {
                "count": int(mask.sum()),
                "actual_long_stay_rate": round(float(y_adopt[mask].mean()), 4),
                "pred_mean_risk": round(float(oof_ens[mask].mean()), 4),
                "roc_auc": round(roc_auc_score_np(y_adopt[mask], oof_ens[mask]), 4),
                "brier_score": round(brier_score_np(y_adopt[mask], oof_ens[mask]), 4),
            }

    # Fit final full Model 1 for export
    m1_coef, m1_intercept, m1_mean, m1_std = fit_logistic_l2(X_adopt, y_adopt, l2=2.0)
    m1_gbdt = CompactGBDT(task="binary", n_estimators=40, lr=0.08, min_leaf=50).fit(X_adopt, y_adopt)

    # --- Task 2: Photo & Profile Fundraising Appeal (Pawpularity 1..100) ---
    X_paw = extract_paw_features(paw_df)
    y_paw = pd.to_numeric(paw_df["Pawpularity"], errors="coerce").fillna(38.0).to_numpy(dtype=float)

    folds_p = kfold_indices(len(y_paw), k=5, seed=SEED + 1)
    oof_p_dummy = np.zeros(len(y_paw))
    oof_p_ridge = np.zeros(len(y_paw))
    oof_p_gbdt = np.zeros(len(y_paw))
    oof_p_ens = np.zeros(len(y_paw))

    for tr, va in folds_p:
        oof_p_dummy[va] = y_paw[tr].mean()
        rc, rb, rm, rs = fit_ridge(X_paw[tr], y_paw[tr], alpha=10.0)
        pr = np.clip(predict_ridge(X_paw[va], rc, rb, rm, rs), 1.0, 100.0)
        oof_p_ridge[va] = pr

        pgb = CompactGBDT(task="regression", n_estimators=30, lr=0.08, min_leaf=50).fit(X_paw[tr], y_paw[tr])
        pg = np.clip(pgb.predict(X_paw[va]), 1.0, 100.0)
        oof_p_gbdt[va] = pg
        oof_p_ens[va] = 0.60 * pr + 0.40 * pg

    def reg_metrics(y_t: np.ndarray, y_p: np.ndarray) -> Dict[str, float]:
        return {
            "rmse": round(rmse_np(y_t, y_p), 4),
            "mae": round(mae_np(y_t, y_p), 4),
            "r2": round(r2_np(y_t, y_p), 4),
        }

    paw_cv = {
        "dummy_mean": reg_metrics(y_paw, oof_p_dummy),
        "ridge_l2": reg_metrics(y_paw, oof_p_ridge),
        "compact_gbdt": reg_metrics(y_paw, oof_p_gbdt),
        "blend_60ridge_40gbdt": reg_metrics(y_paw, oof_p_ens),
    }

    # Fit final full Model 2 for export
    m2_coef, m2_intercept, m2_mean, m2_std = fit_ridge(X_paw, y_paw, alpha=10.0)
    m2_gbdt = CompactGBDT(task="regression", n_estimators=30, lr=0.08, min_leaf=50).fit(X_paw, y_paw)

    # Snap linear weights to the exported precision so the reference cases match the JSON exactly.
    m1_coef, m1_mean, m1_std = np.round(m1_coef, 6), np.round(m1_mean, 6), np.round(m1_std, 6)
    m1_intercept = round(m1_intercept, 6)
    m2_coef, m2_mean, m2_std = np.round(m2_coef, 6), np.round(m2_mean, 6), np.round(m2_std, 6)
    m2_intercept = round(m2_intercept, 6)
    m1_gbdt.init_score = round(m1_gbdt.init_score, 6)
    m2_gbdt.init_score = round(m2_gbdt.init_score, 6)

    # Reference test cases so JS inference tests verify parity with Python.
    ref_cases_adopt = [
        # Fixed, hand-written vectors only: never export a training row.
        {"name": "senior_injured_mixed_dog_no_photo", "vec": [1, math.log1p(72), 1, 1, 3, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, math.log1p(120), 0, 1]},
        {"name": "sample_case_1", "vec": [1, math.log1p(60), 1, 1, 3, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, math.log1p(45), 1, 1]},
        {"name": "sample_case_2", "vec": [0, math.log1p(3), 0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 6, 0, 1, math.log1p(320), 0, 0]},
    ]
    for rc in ref_cases_adopt:
        arr = np.array([rc["vec"]], dtype=float)
        p_lr = float(predict_logistic(arr, m1_coef, m1_intercept, m1_mean, m1_std)[0])
        p_gb = float(m1_gbdt.predict(arr)[0])
        rc["expected_prob"] = round(0.55 * p_lr + 0.45 * p_gb, 8)

    ref_cases_paw = [
        {"name": "blurry_occluded_collage", "vec": [0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 4]},
        {"name": "sharp_closeup_eyes_focus", "vec": [1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0]},
    ]
    for rc in ref_cases_paw:
        arr = np.array([rc["vec"]], dtype=float)
        pr = float(np.clip(predict_ridge(arr, m2_coef, m2_intercept, m2_mean, m2_std)[0], 1.0, 100.0))
        pg = float(np.clip(m2_gbdt.predict(arr)[0], 1.0, 100.0))
        rc["expected_score"] = round(0.60 * pr + 0.40 * pg, 6)

    weights_payload = {
        "schema_version": "1.0.0",
        "generated_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "data_sources": {
            "adoption_model": adopt_source,
            "pawpularity_model": paw_source,
            "adoption_rows": int(len(adopt_df)),
            "pawpularity_rows": int(len(paw_df)),
        },
        "model_1_long_stay": {
            "blend_weights": {"logistic": 0.55, "gbdt": 0.45},
            "features": ADOPT_FEATURES,
            "logistic": {
                "intercept": round(m1_intercept, 6),
                "coef": [round(float(x), 6) for x in m1_coef],
                "mean": [round(float(x), 6) for x in m1_mean],
                "std": [round(float(x), 6) for x in m1_std],
            },
            "gbdt": m1_gbdt.to_dict(),
            "cv_metrics_5fold": adopt_cv,
            "subgroup_analysis": adopt_subgroups,
            "reference_cases": ref_cases_adopt,
        },
        "model_2_pawpularity": {
            "blend_weights": {"ridge": 0.60, "gbdt": 0.40},
            "features": PAW_FEATURES,
            "flag_columns": PAW_FLAG_COLS,
            "ridge": {
                "intercept": round(m2_intercept, 6),
                "coef": [round(float(x), 6) for x in m2_coef],
                "mean": [round(float(x), 6) for x in m2_mean],
                "std": [round(float(x), 6) for x in m2_std],
            },
            "gbdt": m2_gbdt.to_dict(),
            "cv_metrics_5fold": paw_cv,
            "reference_cases": ref_cases_paw,
        },
    }

    APP_DIR.mkdir(parents=True, exist_ok=True)
    ML_DIR.mkdir(parents=True, exist_ok=True)

    weights_path = APP_DIR / "model-weights.json"
    weights_path.write_text(json.dumps(weights_payload, separators=(",", ":")), encoding="utf-8")

    report_path = ML_DIR / "validation-report.json"
    report = {
        "runtime_sec": round(time.time() - t0, 2),
        "weights_size_bytes": weights_path.stat().st_size,
        "data_sources": weights_payload["data_sources"],
        "model_1_cv": adopt_cv,
        "model_1_subgroups": adopt_subgroups,
        "model_2_cv": paw_cv,
    }
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"DONE in {report['runtime_sec']}s | model-weights.json = {report['weights_size_bytes']:,} bytes")
    print("Model 1 (Long-Stay Risk) 5-fold CV:", json.dumps(adopt_cv, indent=2))
    print("Model 2 (Pawpularity) 5-fold CV:", json.dumps(paw_cv, indent=2))


if __name__ == "__main__":
    main()
