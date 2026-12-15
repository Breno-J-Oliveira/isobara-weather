"""Temperature statistics for a daily forecast."""

from typing import Any


def analyze_temperatures(weather_data: dict[str, Any]) -> dict[str, Any] | None:
    """Calculate min, max, mean and thermal range for the forecast."""
    daily = weather_data.get("daily", {})
    dates = daily.get("time", [])
    highs = daily.get("temperature_2m_max", [])
    lows = daily.get("temperature_2m_min", [])
    means = daily.get("temperature_2m_mean", [])

    valid_highs = [
        (dates[index], value)
        for index, value in enumerate(highs)
        if index < len(dates) and isinstance(value, (int, float))
    ]
    valid_lows = [
        (dates[index], value)
        for index, value in enumerate(lows)
        if index < len(dates) and isinstance(value, (int, float))
    ]
    valid_means = [value for value in means if isinstance(value, (int, float))]

    if not valid_highs or not valid_lows or not valid_means:
        return None

    hottest_date, highest = max(valid_highs, key=lambda item: item[1])
    coldest_date, lowest = min(valid_lows, key=lambda item: item[1])

    return {
        "highest_temperature": highest,
        "highest_date": hottest_date,
        "lowest_temperature": lowest,
        "lowest_date": coldest_date,
        "average_temperature": sum(valid_means) / len(valid_means),
        "thermal_range": highest - lowest,
        "days_analyzed": len(valid_means),
    }
