"""City search using the Open-Meteo Geocoding API."""

from typing import Any

from config import GEOCODING_URL
from services.http_client import get_json


def search_cities(city_name: str, country_code: str = "BR") -> list[dict[str, Any]]:
    """Return matching places for a city name."""
    city_name = city_name.strip()
    if not city_name:
        return []

    params = {
        "name": city_name,
        "count": 10,
        "language": "pt",
        "format": "json",
        "countryCode": country_code,
    }
    payload = get_json(GEOCODING_URL, params)
    if payload is None:
        return []

    results = payload.get("results", [])
    return results if isinstance(results, list) else []
