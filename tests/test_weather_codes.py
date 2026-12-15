import unittest

from utils.weather_codes import describe_weather


class WeatherCodeTests(unittest.TestCase):
    def test_known_weather_code(self):
        self.assertEqual(describe_weather(0), "Ceu limpo")
        self.assertEqual(describe_weather(3), "Nublado")

    def test_unknown_weather_code(self):
        self.assertEqual(describe_weather(999), "Condicao desconhecida")
        self.assertEqual(describe_weather(None), "Condicao desconhecida")


if __name__ == "__main__":
    unittest.main()
