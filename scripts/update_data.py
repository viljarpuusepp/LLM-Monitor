#!/usr/bin/env python3
"""
FrontierLens ETL Pipeline
Fetches live LLM benchmark scores and pricing from three public, zero-auth sources:
  1. Epoch AI Capabilities & Benchmarking Hub (CC-BY-4.0)
     https://epoch.ai/data/benchmark_data.zip
  2. OpenRouter Public Models API (CORS-enabled, live pricing & new releases)
     https://openrouter.ai/api/v1/models
  3. Models.dev Catalog API (fallback pricing & metadata)
     https://models.dev/api.json

Outputs:
  - src/data/models.json          (bundled static snapshot for offline ZIP fallback)
  - public/data/models.json       (runtime-refreshable snapshot served with the app)
  - data/llm_monitor_dataset.csv  (tidy CSV export for analysis & submission)
"""

from __future__ import annotations

import csv
import io
import json
import math
import re
import statistics
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

EPOCH_ZIP_URL = "https://epoch.ai/data/benchmark_data.zip"
OPENROUTER_URL = "https://openrouter.ai/api/v1/models"
MODELS_DEV_URL = "https://models.dev/api.json"
EKI_MOODUPUU_URL = "https://xn--mdupuu-pxaa.eki.ee/"
EKI_CSV_URL = "https://raw.githubusercontent.com/keeleinstituut/leaderboard-data-ui/main/summary.csv"

ROOT = Path(__file__).resolve().parent.parent
SRC_DATA_OUT = ROOT / "src" / "data" / "models.json"
PUBLIC_DATA_OUT = ROOT / "public" / "data" / "models.json"
CSV_OUT = ROOT / "data" / "llm_monitor_dataset.csv"

BENCHMARK_DEFS = [
    {
        "id": "gpqa_diamond",
        "sourceName": "GPQA diamond",
        "label": "GPQA Diamond",
        "domain": "PhD Science",
        "description": "Graduate-level biology, physics, and chemistry questions written by domain experts.",
    },
    {
        "id": "otis_aime",
        "sourceName": "OTIS Mock AIME 2024-2025",
        "label": "Mock AIME",
        "domain": "Comp. Math",
        "description": "Olympiad-level competition mathematics problems modeled on the AIME exam.",
    },
    {
        "id": "frontiermath_1_3",
        "sourceName": "FrontierMath-Tiers-1-3-v2-Private",
        "label": "FrontierMath 1–3",
        "domain": "Adv. Math",
        "description": "Private, contamination-resistant research-grade math problems (Tiers 1–3).",
    },
    {
        "id": "frontiermath_t4",
        "sourceName": "FrontierMath-Tier-4-v2-Private",
        "label": "FrontierMath T4",
        "domain": "Research Math",
        "description": "Hardest private FrontierMath tier requiring multi-step mathematical insight.",
    },
    {
        "id": "apex_agents",
        "sourceName": "APEX-Agents",
        "label": "APEX-Agents",
        "domain": "Agentic",
        "description": "Long-horizon multi-step agentic workflows across tools and professional tasks.",
    },
    {
        "id": "simpleqa_verified",
        "sourceName": "SimpleQA Verified",
        "label": "SimpleQA",
        "domain": "Factuality",
        "description": "Short-form factual recall benchmark measuring truthfulness and hallucination resistance.",
    },
    {
        "id": "arc_agi_2",
        "sourceName": "ARC-AGI-2",
        "label": "ARC-AGI-2",
        "domain": "Abstract",
        "description": "Novel visual-symbolic fluid reasoning puzzles resistant to memorization.",
    },
    {
        "id": "simplebench",
        "sourceName": "SimpleBench",
        "label": "SimpleBench",
        "domain": "Common Sense",
        "description": "Tricky everyday spatio-temporal, social, and linguistic reasoning questions.",
    },
    {
        "id": "eki_et",
        "sourceName": "EKI Mõõdupuu",
        "label": "EKI Eesti",
        "domain": "Estonian (EKI)",
        "description": "Estonian Language Institute (EKI) composite across 7 Estonian benchmarks (grammar, terminology, idioms, trivia, hallucinations, propaganda resistance).",
    },
]

EXCLUDED_OR_SUFFIXES = (
    ":free",
    ":batch",
    ":tee",
    ":nitro",
    ":floor",
    ":extended",
    ":online",
    ":exacto",
)

NON_CHAT_HINTS = (
    "lyria",
    "imagen",
    "veo",
    "sora",
    "whisper",
    "tts",
    "embed",
    "rerank",
    "moderation",
    "audio-only",
    "music",
    "stable-diffusion",
    "flux-",
    "dall-e",
)

VARIANT_TOKENS = {
    "preview",
    "latest",
    "open",
    "instruct",
    "chat",
    "exp",
    "experimental",
    "beta",
    "alpha",
    "it",
    "base",
    "thinking",
    "reasoning",
}


def fetch_bytes(url: str, timeout: int = 45) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "FrontierLens-ETL/1.0 (UT-LTAT.02.008 DataViz)",
            "Accept": "*/*",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def norm(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def slug_id(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")


def candidate_keys(raw: str) -> list[str]:
    """Generate multi-tier normalized matching keys from a model name or ID."""
    keys: list[str] = []
    seen: set[str] = set()

    def add(value: str) -> None:
        n = norm(value)
        if n and len(n) >= 2 and n not in seen:
            seen.add(n)
            keys.append(n)

    if not raw:
        return keys

    s = raw.strip()
    if "/" in s:
        s = s.split("/", 1)[1]
    if ":" in s:
        # e.g. "OpenAI: GPT-6.3 Astra" -> "GPT-6.3 Astra"
        left, right = s.split(":", 1)
        if len(left) < 32:
            add(right)
    add(s)

    # Remove parentheticals like "(free)", "(2026-10)"
    no_paren = re.sub(r"\([^)]*\)", " ", s)
    add(no_paren)

    # Remove trailing date stamps like 1017, 0813, 20261017, 2026-10-17
    no_date = re.sub(r"[\s_-]+(20\d{2}[\s_-]?\d{2}[\s_-]?\d{2}|\d{4})$", "", no_paren)
    add(no_date)

    # Remove variant tokens (e.g., "preview", "latest", "open", "instruct")
    base_tokens = [t for t in norm(no_date).split() if t not in VARIANT_TOKENS]
    if base_tokens:
        add(" ".join(base_tokens))

    # Also try joining version numbers separated by spaces/hyphens carefully
    # e.g., "gpt 5 6 sol" is already normalized identically across sources
    return keys


def safe_float(val: Any) -> float | None:
    if val is None or val == "":
        return None
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return None
        return f
    except (TypeError, ValueError):
        return None


def classify_weight(accessibility_group: str, accessibility: str, or_open: bool | None) -> str:
    combined = f"{accessibility_group} {accessibility}".lower()
    if "open" in combined:
        return "open"
    if "closed" in combined or "api" in combined or "hosted" in combined:
        if or_open is True and "closed" not in combined:
            return "open"
        return "closed"
    if or_open is True:
        return "open"
    return "closed"


def is_likely_chat_model(model: dict[str, Any]) -> bool:
    mid = (model.get("id") or "").lower()
    name = (model.get("name") or "").lower()
    arch = model.get("architecture") or {}
    out_mods = arch.get("output_modalities") or []
    if out_mods and "text" not in [str(m).lower() for m in out_mods]:
        return False
    combined = f"{mid} {name}"
    if any(hint in combined for hint in NON_CHAT_HINTS):
        return False
    return True


def build_openrouter_index(or_models: list[dict[str, Any]]) -> tuple[dict[str, list[dict[str, Any]]], set[str]]:
    exact_idx: dict[str, list[dict[str, Any]]] = {}
    free_keys: set[str] = set()

    for m in or_models:
        mid = str(m.get("id") or "")
        if not mid or mid.startswith("~"):
            continue
        if mid.endswith(":free"):
            for raw in (m.get("name") or "", mid.replace(":free", "")):
                for k in candidate_keys(raw):
                    free_keys.add(k)
            continue
        if any(mid.endswith(sfx) for sfx in EXCLUDED_OR_SUFFIXES):
            continue

        pricing = m.get("pricing") or {}
        prompt_raw = safe_float(pricing.get("prompt"))
        comp_raw = safe_float(pricing.get("completion"))
        if prompt_raw is None or comp_raw is None or prompt_raw < 0 or comp_raw < 0:
            continue
        # Skip 0/0 promotional non-standard entries if priced variants exist
        in_pm = prompt_raw * 1e6
        out_pm = comp_raw * 1e6
        # Guard against negative sentinel values (-1) or absurd placeholder numbers
        if in_pm > 500 or out_pm > 1500:
            continue

        entry = {
            "id": mid,
            "name": m.get("name") or mid,
            "inputPricePer1M": round(in_pm, 4),
            "outputPricePer1M": round(out_pm, 4),
            "blendedPricePer1M": round((3.0 * in_pm + out_pm) / 4.0, 4),
            "contextLength": int(m["context_length"]) if safe_float(m.get("context_length")) else None,
            "isOpenWeight": bool(m.get("is_open_weight")) if m.get("is_open_weight") is not None else None,
            "created": int(m["created"]) if safe_float(m.get("created")) else None,
            "knowledgeCutoff": m.get("knowledge_cutoff") or None,
            "source": "openrouter",
        }

        raw_candidates = [m.get("name") or "", mid, m.get("canonical_slug") or ""]
        seen_for_model: set[str] = set()
        for tier, raw in enumerate(raw_candidates):
            for k_idx, k in enumerate(candidate_keys(raw)):
                if k in seen_for_model:
                    continue
                seen_for_model.add(k)
                # Store priority: exact keys first, relaxed keys later
                rec = dict(entry)
                rec["_priority"] = tier * 10 + k_idx
                exact_idx.setdefault(k, []).append(rec)

    # Sort each bucket so lowest priority score and non-zero price wins
    for k, bucket in exact_idx.items():
        bucket.sort(
            key=lambda x: (
                0 if x["blendedPricePer1M"] > 0 else 1,
                x["_priority"],
                len(x["id"]),
            )
        )
    return exact_idx, free_keys


def build_models_dev_index(mdev: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    idx: dict[str, list[dict[str, Any]]] = {}
    for prov_id, pdata in mdev.items():
        if not isinstance(pdata, dict):
            continue
        models_map = pdata.get("models") or {}
        if not isinstance(models_map, dict):
            continue
        for mid, m in models_map.items():
            if not isinstance(m, dict):
                continue
            cost = m.get("cost") or {}
            in_pm = safe_float(cost.get("input"))
            out_pm = safe_float(cost.get("output"))
            if in_pm is None or out_pm is None or in_pm < 0 or out_pm < 0:
                continue
            if in_pm > 500 or out_pm > 1500:
                continue
            limit = m.get("limit") or {}
            ctx = safe_float(limit.get("context"))
            entry = {
                "id": f"{prov_id}/{mid}",
                "name": m.get("name") or mid,
                "inputPricePer1M": round(in_pm, 4),
                "outputPricePer1M": round(out_pm, 4),
                "blendedPricePer1M": round((3.0 * in_pm + out_pm) / 4.0, 4),
                "contextLength": int(ctx) if ctx else None,
                "isOpenWeight": bool(m.get("open_weights")) if m.get("open_weights") is not None else None,
                "knowledgeCutoff": m.get("knowledge") or None,
                "releaseDate": m.get("release_date") or None,
                "source": "models.dev",
            }
            seen_for_model: set[str] = set()
            for tier, raw in enumerate([m.get("name") or "", mid, m.get("canonical_model_id") or ""]):
                for k_idx, k in enumerate(candidate_keys(str(raw))):
                    if k in seen_for_model:
                        continue
                    seen_for_model.add(k)
                    rec = dict(entry)
                    rec["_priority"] = tier * 10 + k_idx
                    idx.setdefault(k, []).append(rec)

    for k, bucket in idx.items():
        bucket.sort(
            key=lambda x: (
                0 if x["blendedPricePer1M"] > 0 else 1,
                x["_priority"],
                len(x["id"]),
            )
        )
    return idx


def find_match(name: str, alt_name: str, index: dict[str, list[dict[str, Any]]]) -> tuple[dict[str, Any] | None, str | None]:
    # Tier 1: exact normalized match on primary or alt name
    for raw in (name, alt_name):
        n = norm(raw)
        if n in index:
            return index[n][0], "exact"
    # Tier 2: relaxed candidate keys (without date stamps / preview suffixes)
    for raw in (name, alt_name):
        for k in candidate_keys(raw):
            if k in index:
                best = index[k][0]
                return best, "normalized"
    return None, None


def build_eki_index(rows: list[dict[str, str]]) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    by_id: dict[str, dict[str, Any]] = {}
    by_key: dict[str, dict[str, Any]] = {}
    for row in rows:
        overall = safe_float(row.get("overall"))
        if overall is None:
            continue
        details = {
            "overall": round(overall, 1),
            "keelenou": round(safe_float(row.get("keelenou")), 1) if safe_float(row.get("keelenou")) is not None else None,
            "termBench": round(safe_float(row.get("term_bench")), 1) if safe_float(row.get("term_bench")) is not None else None,
            "idiomBench": round(safe_float(row.get("idiom_bench")), 1) if safe_float(row.get("idiom_bench")) is not None else None,
            "triviaEt2": round(safe_float(row.get("trivia_et_2")), 1) if safe_float(row.get("trivia_et_2")) is not None else None,
            "triviaEt3": round(safe_float(row.get("trivia_et_3")), 1) if safe_float(row.get("trivia_et_3")) is not None else None,
            "bibBench": round(safe_float(row.get("bib_bench")), 1) if safe_float(row.get("bib_bench")) is not None else None,
            "propagandaResistance": round(safe_float(row.get("propaganda_resistance")), 1) if safe_float(row.get("propaganda_resistance")) is not None else None,
        }
        mid = (row.get("model_id") or "").strip()
        if mid:
            by_id[mid] = details
            for k in candidate_keys(mid):
                by_key.setdefault(k, details)
        nm = (row.get("name") or "").strip()
        if nm:
            for k in candidate_keys(nm):
                by_key.setdefault(k, details)
    return by_id, by_key


def main() -> None:
    print("Fetching Epoch AI benchmark_data.zip ...")
    epoch_bytes = fetch_bytes(EPOCH_ZIP_URL, timeout=60)
    print(f"  Downloaded {len(epoch_bytes):,} bytes")

    print("Fetching OpenRouter /api/v1/models ...")
    or_payload = json.loads(fetch_bytes(OPENROUTER_URL, timeout=30).decode("utf-8"))
    or_models: list[dict[str, Any]] = or_payload.get("data") or []
    print(f"  Retrieved {len(or_models)} OpenRouter model listings")

    print("Fetching Models.dev /api.json ...")
    mdev_payload = json.loads(fetch_bytes(MODELS_DEV_URL, timeout=30).decode("utf-8"))
    print(f"  Retrieved {len(mdev_payload)} Models.dev providers")

    eki_rows: list[dict[str, str]] = []
    try:
        print("Fetching EKI Keelemudelite mõõdupuu summary.csv ...")
        eki_text = fetch_bytes(EKI_CSV_URL, timeout=25).decode("utf-8-sig", errors="replace")
        eki_rows = list(csv.DictReader(io.StringIO(eki_text)))
        print(f"  Retrieved {len(eki_rows)} EKI Mõõdupuu evaluations")
    except Exception as exc:
        print(f"  WARNING: Could not fetch EKI Mõõdupuu ({exc}); continuing without EKI scores")

    eki_by_id, eki_by_key = build_eki_index(eki_rows)

    with zipfile.ZipFile(io.BytesIO(epoch_bytes)) as zf:
        eci_rows = list(
            csv.DictReader(
                io.StringIO(
                    zf.read("epoch_capabilities_index/eci_scores.csv").decode("utf-8-sig", errors="replace")
                )
            )
        )
        proc_rows = list(
            csv.DictReader(
                io.StringIO(
                    zf.read("epoch_capabilities_index/processed_data_for_eci.csv").decode(
                        "utf-8-sig", errors="replace"
                    )
                )
            )
        )

    print(f"  Parsed {len(eci_rows)} ECI models and {len(proc_rows)} benchmark evaluations")

    # Build lookup of benchmark scores per Epoch Model name
    source_to_id = {b["sourceName"]: b["id"] for b in BENCHMARK_DEFS}
    bench_scores: dict[str, dict[str, float]] = {}
    for row in proc_rows:
        bname = (row.get("benchmark") or "").strip()
        if bname not in source_to_id:
            continue
        bid = source_to_id[bname]
        model_key = (row.get("Model") or row.get("model") or "").strip()
        perf = safe_float(row.get("performance"))
        if not model_key or perf is None:
            continue
        # Validate 0..1 range (or if already >1 and <=100, normalize)
        if 0.0 <= perf <= 1.0:
            pct = round(perf * 100.0, 1)
        elif 1.0 < perf <= 100.0:
            pct = round(perf, 1)
        else:
            continue
        prev = bench_scores.setdefault(model_key, {}).get(bid)
        if prev is None or pct > prev:
            bench_scores[model_key][bid] = pct

    or_idx, free_keys = build_openrouter_index(or_models)
    mdev_idx = build_models_dev_index(mdev_payload)

    models_out: list[dict[str, Any]] = []
    matched_or_ids: set[str] = set()
    matched_norms: set[str] = set()

    for r in eci_rows:
        model_name = (r.get("Model") or "").strip()
        display_name = (r.get("Display name") or model_name).strip()
        eci_val = safe_float(r.get("eci"))
        if not display_name or eci_val is None:
            continue

        or_hit, or_quality = find_match(display_name, model_name, or_idx)
        mdev_hit, mdev_quality = (None, None)
        if or_hit is None or or_hit["blendedPricePer1M"] <= 0:
            mdev_hit, mdev_quality = find_match(display_name, model_name, mdev_idx)

        chosen = None
        match_quality = None
        if or_hit is not None and (or_hit["blendedPricePer1M"] > 0 or mdev_hit is None):
            chosen = or_hit
            match_quality = or_quality
        elif mdev_hit is not None:
            chosen = mdev_hit
            match_quality = mdev_quality

        if or_hit is not None:
            matched_or_ids.add(or_hit["id"])
        for k in candidate_keys(display_name) + candidate_keys(model_name):
            matched_norms.add(k)

        has_free = any(k in free_keys for k in candidate_keys(display_name) + candidate_keys(model_name))

        scores_map = bench_scores.get(model_name, {})
        # Match EKI Mõõdupuu Estonian benchmark by OpenRouter ID or normalized name
        eki_hit = None
        if or_hit is not None and or_hit["id"] in eki_by_id:
            eki_hit = eki_by_id[or_hit["id"]]
        else:
            for k in candidate_keys(display_name) + candidate_keys(model_name):
                if k in eki_by_key:
                    eki_hit = eki_by_key[k]
                    break
        if eki_hit is not None:
            scores_map = dict(scores_map)
            scores_map["eki_et"] = eki_hit["overall"]

        # Fill missing benchmark keys explicitly as None so JSON schema is uniform
        benchmarks_clean = {b["id"]: scores_map.get(b["id"], None) for b in BENCHMARK_DEFS}
        bench_count = sum(1 for v in benchmarks_clean.values() if v is not None)

        weight_type = classify_weight(
            r.get("Accessibility group") or "",
            r.get("Model accessibility") or "",
            chosen["isOpenWeight"] if chosen else None,
        )

        # Avoid keeping misleading 0-price entries from unverified sources unless clearly open/free
        in_price = chosen["inputPricePer1M"] if chosen else None
        out_price = chosen["outputPricePer1M"] if chosen else None
        blended_price = chosen["blendedPricePer1M"] if chosen else None
        if blended_price is not None and blended_price <= 0:
            has_free = True
            in_price = None
            out_price = None
            blended_price = None

        rec = {
            "id": slug_id(display_name),
            "name": display_name,
            "epochModel": model_name,
            "organization": (r.get("Organization") or "Unknown").strip(),
            "country": (r.get("Country (of organization)") or "Unknown").strip(),
            "releaseDate": (r.get("date") or "").strip() or None,
            "weightType": weight_type,
            "accessibility": (r.get("Model accessibility") or r.get("Accessibility group") or "").strip(),
            "eci": round(eci_val, 2),
            "eciCiLow": round(safe_float(r.get("eci_ci_low")) or eci_val, 2),
            "eciCiHigh": round(safe_float(r.get("eci_ci_high")) or eci_val, 2),
            "inputPricePer1M": round(in_price, 4) if in_price is not None else None,
            "outputPricePer1M": round(out_price, 4) if out_price is not None else None,
            "blendedPricePer1M": round(blended_price, 4) if blended_price is not None else None,
            "priceSource": chosen["source"] if (chosen and blended_price is not None) else None,
            "matchQuality": match_quality if (chosen and blended_price is not None) else None,
            "openRouterId": or_hit["id"] if or_hit else None,
            "hasFreeTier": has_free,
            "contextLength": chosen.get("contextLength") if chosen else None,
            "knowledgeCutoff": chosen.get("knowledgeCutoff") if chosen else None,
            "benchmarks": benchmarks_clean,
            "benchmarkCount": bench_count,
            "ekiDetails": eki_hit,
        }
        models_out.append(rec)

    # Sort descending by ECI
    models_out.sort(key=lambda m: m["eci"], reverse=True)

    # Build recent OpenRouter releases list (deduped base chat models, newest first)
    seen_recent_bases: set[str] = set()
    recent_or: list[dict[str, Any]] = []
    for m in sorted(or_models, key=lambda x: safe_float(x.get("created")) or 0, reverse=True):
        mid = str(m.get("id") or "")
        if not mid or mid.startswith("~"):
            continue
        if any(mid.endswith(sfx) for sfx in EXCLUDED_OR_SUFFIXES):
            continue
        if not is_likely_chat_model(m):
            continue
        raw_name = str(m.get("name") or mid)
        display = raw_name.split(":", 1)[1].strip() if ":" in raw_name else raw_name
        provider = raw_name.split(":", 1)[0].strip() if ":" in raw_name else mid.split("/", 1)[0]
        base_key = norm(display)
        if not base_key or base_key in seen_recent_bases:
            continue
        seen_recent_bases.add(base_key)

        pricing = m.get("pricing") or {}
        pr_in = safe_float(pricing.get("prompt"))
        pr_out = safe_float(pricing.get("completion"))
        in_pm = round(pr_in * 1e6, 4) if (pr_in is not None and pr_in >= 0 and pr_in * 1e6 <= 500) else None
        out_pm = round(pr_out * 1e6, 4) if (pr_out is not None and pr_out >= 0 and pr_out * 1e6 <= 1500) else None
        blended = round((3.0 * in_pm + out_pm) / 4.0, 4) if (in_pm is not None and out_pm is not None) else None
        created_ts = int(m["created"]) if safe_float(m.get("created")) else None
        created_iso = (
            datetime.fromtimestamp(created_ts, tz=timezone.utc).strftime("%Y-%m-%d")
            if created_ts
            else None
        )

        is_matched = (mid in matched_or_ids) or any(k in matched_norms for k in candidate_keys(display))
        recent_or.append(
            {
                "id": mid,
                "name": display,
                "provider": provider,
                "created": created_ts,
                "releaseDate": created_iso,
                "weightType": "open" if m.get("is_open_weight") else "closed",
                "inputPricePer1M": in_pm,
                "outputPricePer1M": out_pm,
                "blendedPricePer1M": blended,
                "contextLength": int(m["context_length"]) if safe_float(m.get("context_length")) else None,
                "hasFreeTier": any(k in free_keys for k in candidate_keys(display)),
                "matchedEciModel": is_matched,
            }
        )
        if len(recent_or) >= 30:
            break

    # Compute benchmark summary statistics
    benchmark_meta = []
    for b in BENCHMARK_DEFS:
        bid = b["id"]
        vals = [m["benchmarks"][bid] for m in models_out if m["benchmarks"][bid] is not None]
        benchmark_meta.append(
            {
                "id": bid,
                "label": b["label"],
                "domain": b["domain"],
                "description": b["description"],
                "sourceName": b["sourceName"],
                "coverage": len(vals),
                "min": round(min(vals), 1) if vals else 0,
                "max": round(max(vals), 1) if vals else 0,
                "median": round(statistics.median(vals), 1) if vals else 0,
            }
        )

    priced_count = sum(1 for m in models_out if m["blendedPricePer1M"] is not None)
    open_count = sum(1 for m in models_out if m["weightType"] == "open")
    closed_count = sum(1 for m in models_out if m["weightType"] == "closed")
    dates = [m["releaseDate"] for m in models_out if m["releaseDate"]]
    latest_date = max(dates) if dates else None

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    dataset = {
        "generatedAt": generated_at,
        "sourceUrls": {
            "epochAi": EPOCH_ZIP_URL,
            "epochPortal": "https://epoch.ai/benchmarks",
            "openRouter": OPENROUTER_URL,
            "modelsDev": MODELS_DEV_URL,
            "ekiMoodupuu": EKI_MOODUPUU_URL,
            "ekiDataCsv": EKI_CSV_URL,
        },
        "counts": {
            "totalBenchmarked": len(models_out),
            "pricedBenchmarked": priced_count,
            "openWeight": open_count,
            "closedWeight": closed_count,
            "openRouterCatalogTotal": len(or_models),
            "recentOpenRouterCount": len(recent_or),
            "unbenchmarkedNewReleases": sum(1 for x in recent_or if not x["matchedEciModel"]),
        },
        "latestReleaseDate": latest_date,
        "benchmarks": benchmark_meta,
        "models": models_out,
        "recentOpenRouterModels": recent_or,
    }

    # Ensure output directories exist
    for path in (SRC_DATA_OUT, PUBLIC_DATA_OUT, CSV_OUT):
        path.parent.mkdir(parents=True, exist_ok=True)

    json_text = json.dumps(dataset, ensure_ascii=False, indent=2)
    SRC_DATA_OUT.write_text(json_text, encoding="utf-8")
    PUBLIC_DATA_OUT.write_text(json_text, encoding="utf-8")

    # Export tidy CSV for course submission / external inspection
    fieldnames = [
        "id",
        "name",
        "organization",
        "country",
        "release_date",
        "weight_type",
        "eci",
        "eci_ci_low",
        "eci_ci_high",
        "input_price_per_1m_usd",
        "output_price_per_1m_usd",
        "blended_price_per_1m_usd",
        "price_source",
        "context_length",
        "has_free_tier",
    ] + [f"bench_{b['id']}" for b in BENCHMARK_DEFS]

    with CSV_OUT.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for m in models_out:
            row = {
                "id": m["id"],
                "name": m["name"],
                "organization": m["organization"],
                "country": m["country"],
                "release_date": m["releaseDate"] or "",
                "weight_type": m["weightType"],
                "eci": m["eci"],
                "eci_ci_low": m["eciCiLow"],
                "eci_ci_high": m["eciCiHigh"],
                "input_price_per_1m_usd": "" if m["inputPricePer1M"] is None else m["inputPricePer1M"],
                "output_price_per_1m_usd": "" if m["outputPricePer1M"] is None else m["outputPricePer1M"],
                "blended_price_per_1m_usd": "" if m["blendedPricePer1M"] is None else m["blendedPricePer1M"],
                "price_source": m["priceSource"] or "",
                "context_length": "" if m["contextLength"] is None else m["contextLength"],
                "has_free_tier": m["hasFreeTier"],
            }
            for b in BENCHMARK_DEFS:
                val = m["benchmarks"][b["id"]]
                row[f"bench_{b['id']}"] = "" if val is None else val
            writer.writerow(row)

    print("\n=== ETL Complete ===")
    print(f"Total ECI models:        {len(models_out)}")
    print(f"Matched with pricing:    {priced_count}")
    print(f"Open-weight / Closed:    {open_count} / {closed_count}")
    print(f"Latest release date:     {latest_date}")
    print(f"Recent OpenRouter feed:  {len(recent_or)} ({dataset['counts']['unbenchmarkedNewReleases']} awaiting ECI)")
    print(f"Outputs written:\n  - {SRC_DATA_OUT}\n  - {PUBLIC_DATA_OUT}\n  - {CSV_OUT}")


if __name__ == "__main__":
    main()
