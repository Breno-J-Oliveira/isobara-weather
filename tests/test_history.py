import csv
import tempfile
import unittest
from pathlib import Path

from storage.history import FIELDNAMES, read_history, save_consultation


class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.history_file = Path(self.temp_dir.name) / "data" / "history.csv"

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_saves_and_reads_consultation(self):
        city = {"name": "Santo André", "admin1": "São Paulo", "country": "Brasil"}
        weather = {
            "current": {
                "time": "2026-12-15T10:00",
                "temperature_2m": 25.0,
                "apparent_temperature": 27.0,
                "relative_humidity_2m": 70,
                "wind_speed_10m": 12.0,
                "precipitation": 0.0,
                "weather_code": 3,
            },
            "daily": {"precipitation_probability_max": [20]},
        }

        save_consultation(city, weather, self.history_file)
        records = read_history(self.history_file)

        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["city"], "Santo André")
        self.assertEqual(records[0]["temperature_c"], "25.0")
        self.assertEqual(records[0]["condition"], "Nublado")

    def test_migrates_legacy_portuguese_columns(self):
        self.history_file.parent.mkdir(parents=True, exist_ok=True)
        with self.history_file.open("w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(
                file,
                fieldnames=["consulta_em", "cidade", "estado", "temperatura_c", "condicao"],
            )
            writer.writeheader()
            writer.writerow({
                "consulta_em": "2026-12-15 10:00:00",
                "cidade": "Santo André",
                "estado": "São Paulo",
                "temperatura_c": "25.0",
                "condicao": "Nublado",
            })

        city = {"name": "São Paulo", "admin1": "São Paulo", "country": "Brasil"}
        weather = {
            "current": {
                "time": "2026-12-15T11:00",
                "temperature_2m": 26.0,
                "weather_code": 1,
            },
            "daily": {"precipitation_probability_max": [10]},
        }

        save_consultation(city, weather, self.history_file)
        records = read_history(self.history_file)

        self.assertEqual(len(records), 2)
        self.assertEqual(records[0]["city"], "Santo André")
        self.assertEqual(records[1]["city"], "São Paulo")

        with self.history_file.open("r", newline="", encoding="utf-8-sig") as file:
            self.assertEqual(next(csv.reader(file)), FIELDNAMES)


if __name__ == "__main__":
    unittest.main()
