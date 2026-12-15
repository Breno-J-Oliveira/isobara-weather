"""CSV persistence for weather consultation history."""

import csv
from datetime import datetime
from pathlib import Path
from typing import Any

from config import HISTORY_FILE
from utils.weather_codes import describe_weather

FIELDNAMES = [
    "consulted_at",
    "city",
    "state",
    "country",
    "weather_time",
    "temperature_c",
    "feels_like_c",
    "humidity_percent",
    "wind_kmh",
    "precipitation_mm",
    "condition",
    "rain_probability_percent",
]

# Older versions of Isobara used Portuguese column names. These mappings
# preserve a history.csv created by that version when the app is upgraded.
LEGACY_FIELDS = {
    "consulta_em": "consulted_at",
    "cidade": "city",
    "estado": "state",
    "pais": "country",
    "data_clima": "weather_time",
    "temperatura_c": "temperature_c",
    "sensacao_termica_c": "feels_like_c",
    "umidade_percent": "humidity_percent",
    "vento_kmh": "wind_kmh",
    "precipitacao_mm": "precipitation_mm",
    "condicao": "condition",
    "probabilidade_chuva_percent": "rain_probability_percent",
}


def _canonicalize_record(record: dict[str, str]) -> dict[str, str]:
    """Convert old Portuguese field names to the current CSV schema."""
    normalized = dict(record)
    for old_name, new_name in LEGACY_FIELDS.items():
        if old_name in normalized and new_name not in normalized:
            normalized[new_name] = normalized[old_name]
    return {field: normalized.get(field, "") for field in FIELDNAMES}


def _read_raw_records(file_path: Path) -> tuple[list[dict[str, str]], list[str] | None]:
    if not file_path.exists() or file_path.stat().st_size == 0:
        return [], None
    with file_path.open("r", newline="", encoding="utf-8-sig") as csv_file:
        reader = csv.DictReader(csv_file)
        return list(reader), reader.fieldnames


def _rewrite_records(records: list[dict[str, str]], file_path: Path) -> None:
    file_path.parent.mkdir(parents=True, exist_ok=True)
    with file_path.open("w", newline="", encoding="utf-8-sig") as csv_file:
        writer = csv.DictWriter(csv_file, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(_canonicalize_record(record) for record in records)


def save_consultation(city: dict[str, Any], weather_data: dict[str, Any], file_path: Path = HISTORY_FILE) -> None:
    """Append one current-weather snapshot to the CSV history."""
    current = weather_data["current"]
    daily = weather_data.get("daily", {})
    probabilities = daily.get("precipitation_probability_max", [])
    rain_probability = probabilities[0] if probabilities else ""

    record = {
        "consulted_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "city": city.get("name", ""),
        "state": city.get("admin1", ""),
        "country": city.get("country", ""),
        "weather_time": current.get("time", ""),
        "temperature_c": current.get("temperature_2m", ""),
        "feels_like_c": current.get("apparent_temperature", ""),
        "humidity_percent": current.get("relative_humidity_2m", ""),
        "wind_kmh": current.get("wind_speed_10m", ""),
        "precipitation_mm": current.get("precipitation", ""),
        "condition": describe_weather(current.get("weather_code")),
        "rain_probability_percent": rain_probability,
    }

    file_path.parent.mkdir(parents=True, exist_ok=True)
    existing_records, existing_fields = _read_raw_records(file_path)

    if existing_fields is not None and existing_fields != FIELDNAMES:
        # Upgrade an older CSV format before appending the new record.
        _rewrite_records(existing_records, file_path)

    file_exists = file_path.exists() and file_path.stat().st_size > 0
    with file_path.open("a", newline="", encoding="utf-8-sig") as csv_file:
        writer = csv.DictWriter(csv_file, fieldnames=FIELDNAMES)
        if not file_exists:
            writer.writeheader()
        writer.writerow(record)


def read_history(file_path: Path = HISTORY_FILE) -> list[dict[str, str]]:
    """Read saved consultations and normalize records from older versions."""
    records, _ = _read_raw_records(file_path)
    return [_canonicalize_record(record) for record in records]
