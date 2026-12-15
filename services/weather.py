"""Weather forecast integration using the Open-Meteo Forecast API."""

from typing import Any

from config import FORECAST_DAYS, WEATHER_URL
from services.http_client import get_json

CURRENT_VARIABLES = ",".join(
    [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "precipitation",
        "weather_code",
        "wind_speed_10m",
    ]
)

DAILY_VARIABLES = ",".join(
    [
        "temperature_2m_max",
        "temperature_2m_min",
        "temperature_2m_mean",
        "precipitation_probability_max",
        "precipitation_sum",
        "weather_code",
    ]
)


def get_weather(city: dict[str, Any]) -> dict[str, Any] | None:
    """Retrieve current conditions and a multi-day forecast for a city."""
    params = {
        "latitude": city["latitude"],
        "longitude": city["longitude"],
        "current": CURRENT_VARIABLES,
        "daily": DAILY_VARIABLES,
        "forecast_days": FORECAST_DAYS,
        "timezone": "auto",
    }
    payload = get_json(WEATHER_URL, params)

    if payload is None:
        return None
    if not isinstance(payload.get("current"), dict) or not isinstance(payload.get("daily"), dict):
        print("A resposta meteorologica esta incompleta.")
        return None
    return payload
