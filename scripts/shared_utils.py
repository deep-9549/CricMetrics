from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW_CSV = ROOT / "data" / "raw" / "ipl_data.csv"
OUT_DIR = ROOT / "public" / "data"


def read_ipl_data() -> pd.DataFrame:
    df = pd.read_csv(RAW_CSV, low_memory=False)
    df.columns = [str(col).strip() for col in df.columns]

    if "Unnamed: 0" in df.columns:
        df = df.drop(columns=["Unnamed: 0"])

    if "season" in df.columns:
        season_raw = df["season"].astype(str).str.strip()
        year_from_date = None

        if "date" in df.columns:
            parsed_dates = pd.to_datetime(df["date"], errors="coerce", dayfirst=True)
            year_from_date = pd.to_numeric(parsed_dates.dt.year, errors="coerce")

        season_numeric = pd.to_numeric(season_raw, errors="coerce")
        slash_mask = season_raw.str.contains("/", regex=False, na=False)

        if year_from_date is not None:
            season_numeric = season_numeric.where(~slash_mask, year_from_date)
            season_numeric = season_numeric.fillna(year_from_date)

        df["season"] = season_numeric

    return df


def to_numeric(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    for col in columns:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
    return df


def to_bool(series: pd.Series) -> pd.Series:
    lowered = series.astype(str).str.strip().str.lower()
    return lowered.isin(["1", "true", "t", "yes", "y"])


def safe_div(numerator: float, denominator: float) -> float:
    if denominator in (0, None) or pd.isna(denominator):
        return 0.0
    return float(numerator) / float(denominator)


def round2(value: float) -> float:
    return round(float(value), 2)


def json_default(value: Any) -> Any:
    if isinstance(value, (pd.Timestamp,)):
        return value.isoformat()
    if pd.isna(value):
        return None
    return value


def sanitize_for_json(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: sanitize_for_json(v) for k, v in value.items()}
    if isinstance(value, list):
        return [sanitize_for_json(item) for item in value]
    if isinstance(value, tuple):
        return [sanitize_for_json(item) for item in value]
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return None
        return value
    try:
        if pd.isna(value):
            return None
    except Exception:
        pass
    return value


def write_json(filename: str, payload: dict[str, Any]) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUT_DIR / filename
    cleaned_payload = sanitize_for_json(payload)
    with target.open("w", encoding="utf-8") as f:
        json.dump(
            cleaned_payload,
            f,
            indent=2,
            ensure_ascii=True,
            default=json_default,
            allow_nan=False,
        )
