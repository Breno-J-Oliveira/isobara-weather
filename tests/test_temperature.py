import unittest

from analysis.temperature import analyze_temperatures


class TemperatureAnalysisTests(unittest.TestCase):
    def test_calculates_forecast_statistics(self):
        payload = {
            "daily": {
                "time": ["2026-12-15", "2026-12-16", "2026-12-17"],
                "temperature_2m_max": [28.0, 31.0, 26.0],
                "temperature_2m_min": [18.0, 20.0, 17.0],
                "temperature_2m_mean": [23.0, 25.0, 21.0],
            }
        }

        result = analyze_temperatures(payload)

        self.assertIsNotNone(result)
        self.assertEqual(result["highest_temperature"], 31.0)
        self.assertEqual(result["highest_date"], "2026-12-16")
        self.assertEqual(result["lowest_temperature"], 17.0)
        self.assertEqual(result["lowest_date"], "2026-12-17")
        self.assertAlmostEqual(result["average_temperature"], 23.0)
        self.assertEqual(result["thermal_range"], 14.0)
        self.assertEqual(result["days_analyzed"], 3)

    def test_returns_none_when_data_is_incomplete(self):
        payload = {
            "daily": {
                "time": [],
                "temperature_2m_max": [],
                "temperature_2m_min": [],
                "temperature_2m_mean": [],
            }
        }
        self.assertIsNone(analyze_temperatures(payload))


if __name__ == "__main__":
    unittest.main()
