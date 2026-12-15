"""Isobara command-line application."""

from typing import Any

from analysis.temperature import analyze_temperatures
from services.geocoding import search_cities
from services.weather import get_weather
from storage.history import read_history, save_consultation
from utils.weather_codes import describe_weather
from visualization.charts import generate_weather_charts


def ask_city() -> dict[str, Any] | None:
    """Ask for a city and let the user choose one geocoding result."""
    city_name = input("\nDigite o nome da cidade: ").strip()
    if not city_name:
        print("O nome da cidade nao pode ficar vazio.")
        return None

    cities = search_cities(city_name)
    if not cities:
        print("Nenhuma cidade encontrada ou nao foi possivel consultar a API.")
        return None

    print("\nCidades encontradas:\n")
    for index, city in enumerate(cities, start=1):
        state = city.get("admin1", "Estado desconhecido")
        country = city.get("country", "Pais desconhecido")
        print(f"{index} - {city.get('name', 'Sem nome')} / {state} / {country}")

    while True:
        selection = input("\nSelecione a cidade (ou 0 para cancelar): ").strip()
        if selection == "0":
            return None
        try:
            selected_index = int(selection)
        except ValueError:
            print("Digite um numero valido.")
            continue

        if 1 <= selected_index <= len(cities):
            return cities[selected_index - 1]
        print("Opcao fora da lista. Tente novamente.")


def _number(value: Any, suffix: str = "", decimals: int = 1) -> str:
    """Format an API value without crashing when it is missing."""
    if value is None:
        return "N/D"
    if isinstance(value, (int, float)):
        return f"{value:.{decimals}f}{suffix}"
    return f"{value}{suffix}"


def show_current_weather(city: dict[str, Any], weather_data: dict[str, Any]) -> None:
    current = weather_data["current"]
    daily = weather_data["daily"]
    probabilities = daily.get("precipitation_probability_max", [])
    rain_probability = probabilities[0] if probabilities else None

    print("\n" + "=" * 48)
    print("                  ISOBARA")
    print("               CLIMA ATUAL")
    print("=" * 48)
    print(f"Cidade: {city.get('name', 'N/D')} - {city.get('admin1', 'N/D')}")
    print(f"Horario dos dados: {current.get('time', 'N/D')}")
    print("-" * 48)
    print(f"Temperatura:       {_number(current.get('temperature_2m'), ' °C')}")
    print(f"Sensacao termica:  {_number(current.get('apparent_temperature'), ' °C')}")
    print(f"Umidade:           {_number(current.get('relative_humidity_2m'), '%', 0)}")
    print(f"Vento:             {_number(current.get('wind_speed_10m'), ' km/h')}")
    print(f"Precipitacao:      {_number(current.get('precipitation'), ' mm')}")
    print(f"Chuva hoje:        {_number(rain_probability, '%', 0)}")
    print(f"Condicao:          {describe_weather(current.get('weather_code'))}")
    print("=" * 48)
    print("Fonte dos dados: Open-Meteo (open-meteo.com)")


def show_forecast(weather_data: dict[str, Any]) -> None:
    daily = weather_data["daily"]
    dates = daily.get("time", [])
    highs = daily.get("temperature_2m_max", [])
    lows = daily.get("temperature_2m_min", [])
    probabilities = daily.get("precipitation_probability_max", [])
    codes = daily.get("weather_code", [])

    print("\n" + "=" * 60)
    print("                 PREVISAO PARA 7 DIAS")
    print("=" * 60)

    for index, date in enumerate(dates):
        high = highs[index] if index < len(highs) else None
        low = lows[index] if index < len(lows) else None
        rain = probabilities[index] if index < len(probabilities) else None
        code = codes[index] if index < len(codes) else None
        print(f"\n{date} | {describe_weather(code)}")
        print(f"  Minima: {_number(low, ' °C')} | Maxima: {_number(high, ' °C')}")
        print(f"  Probabilidade de precipitacao: {_number(rain, '%', 0)}")

    print("\nFonte dos dados: Open-Meteo (open-meteo.com)")


def show_temperature_analysis(weather_data: dict[str, Any]) -> None:
    result = analyze_temperatures(weather_data)
    if result is None:
        print("\nNao ha dados suficientes para calcular as estatisticas.")
        return

    print("\n" + "=" * 48)
    print("              ANALISE DE TEMPERATURAS")
    print("=" * 48)
    print(f"Maior maxima:       {result['highest_temperature']:.1f} °C ({result['highest_date']})")
    print(f"Menor minima:       {result['lowest_temperature']:.1f} °C ({result['lowest_date']})")
    print(f"Media das medias:   {result['average_temperature']:.1f} °C")
    print(f"Amplitude termica:  {result['thermal_range']:.1f} °C")
    print(f"Dias analisados:    {result['days_analyzed']}")


def show_history() -> None:
    try:
        records = read_history()
    except OSError as error:
        print(f"\nNao foi possivel ler o historico: {error}")
        return

    if not records:
        print("\nO historico ainda esta vazio.")
        return

    print("\n" + "=" * 60)
    print("                  HISTORICO DE CONSULTAS")
    print("=" * 60)
    print(f"Total de consultas salvas: {len(records)}\n")

    for index, record in enumerate(reversed(records[-10:]), start=1):
        print(f"{index}. {record.get('city', 'N/D')} - {record.get('state', 'N/D')}")
        print(f"   Consultado em: {record.get('consulted_at', 'N/D')}")
        print(f"   Temperatura: {_number(_to_float(record.get('temperature_c')), ' °C')}")
        print(f"   Condicao: {record.get('condition', 'N/D')}")
        print("-" * 60)


def _to_float(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def run_weather_action(option: str) -> None:
    city = ask_city()
    if city is None:
        return

    weather_data = get_weather(city)
    if weather_data is None:
        return

    try:
        save_consultation(city, weather_data)
    except (OSError, KeyError, TypeError) as error:
        print(f"\nAviso: nao foi possivel salvar o historico: {error}")

    if option == "1":
        show_current_weather(city, weather_data)
    elif option == "2":
        show_forecast(weather_data)
    elif option == "3":
        show_temperature_analysis(weather_data)
    elif option == "5":
        try:
            files = generate_weather_charts(city, weather_data)
            print("\nGraficos gerados com sucesso:")
            for file_path in files:
                print(f"- {file_path}")
        except (OSError, ValueError, KeyError, TypeError) as error:
            print(f"\nNao foi possivel gerar os graficos: {error}")


def main() -> None:
    while True:
        print("\n" + "=" * 48)
        print("                    ISOBARA")
        print("              WEATHER INTELLIGENCE")
        print("=" * 48)
        print("1 - Consultar clima atual")
        print("2 - Previsao para 7 dias")
        print("3 - Analise de temperaturas")
        print("4 - Consultar historico")
        print("5 - Gerar graficos")
        print("6 - Sair")

        option = input("\nSelecione uma opcao: ").strip()

        if option == "6":
            print("\nEncerrando Isobara...")
            break
        elif option == "4":
            show_history()
        elif option in {"1", "2", "3", "5"}:
            run_weather_action(option)
        else:
            print("\nOpcao invalida. Escolha uma opcao de 1 a 6.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\n\nExecucao encerrada pelo usuario.")
