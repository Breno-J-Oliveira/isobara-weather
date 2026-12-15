"""Generate PNG charts from a daily weather forecast."""

import re
import unicodedata
from datetime import datetime
from pathlib import Path
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from config import REPORTS_DIR


def _safe_filename(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value)
    ascii_name = normalized.encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "_", ascii_name)
    return cleaned.strip("_").lower() or "city"


def generate_weather_charts(city: dict[str, Any], weather_data: dict[str, Any], output_dir: Path = REPORTS_DIR) -> list[Path]:
    """Save temperature and precipitation-probability charts as PNG files."""
    daily = weather_data.get("daily", {})
    dates = daily.get("time", [])
    highs = daily.get("temperature_2m_max", [])
    lows = daily.get("temperature_2m_min", [])
    means = daily.get("temperature_2m_mean", [])
    rain_probabilities = daily.get("precipitation_probability_max", [])

    if not dates or not highs or not lows:
        raise ValueError("Nao existem dados suficientes para gerar os graficos.")

    output_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    city_name = _safe_filename(city.get("name", "city"))
    generated_files: list[Path] = []

    # Temperature chart
    fig, ax = plt.subplots(figsize=(10, 5))
    try:
        ax.plot(dates, highs, marker="o", label="Maxima")
        ax.plot(dates, means, marker="o", label="Media")
        ax.plot(dates, lows, marker="o", label="Minima")
        ax.fill_between(dates, lows, highs, alpha=0.15)
        ax.set_title(f"Previsao de temperatura - {city.get('name', '')}")
        ax.set_xlabel("Data")
        ax.set_ylabel("Temperatura (°C)")
        ax.grid(True, alpha=0.3)
        ax.legend()
        fig.autofmt_xdate()
        fig.tight_layout()

        temperature_path = output_dir / f"{city_name}_temperaturas_{stamp}.png"
        fig.savefig(temperature_path, dpi=150, bbox_inches="tight")
        generated_files.append(temperature_path)
    finally:
        plt.close(fig)

    # Rain probability chart
    fig, ax = plt.subplots(figsize=(10, 5))
    try:
        rain_values = [float("nan") if value is None else value for value in rain_probabilities]
        if not rain_values:
            rain_values = [float("nan")] * len(dates)
        ax.bar(dates[:len(rain_values)], rain_values, label="Probabilidade de precipitacao")
        ax.set_title(f"Probabilidade de precipitacao - {city.get('name', '')}")
        ax.set_xlabel("Data")
        ax.set_ylabel("Probabilidade (%)")
        ax.set_ylim(0, 100)
        ax.grid(axis="y", alpha=0.3)
        ax.legend()
        fig.autofmt_xdate()
        fig.tight_layout()

        rain_path = output_dir / f"{city_name}_chuva_{stamp}.png"
        fig.savefig(rain_path, dpi=150, bbox_inches="tight")
        generated_files.append(rain_path)
    finally:
        plt.close(fig)

    return generated_files
