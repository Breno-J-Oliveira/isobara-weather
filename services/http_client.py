"""Small HTTP helper for JSON APIs."""

from typing import Any

import requests

from config import REQUEST_TIMEOUT


def get_json(url: str, params: dict[str, Any]) -> dict[str, Any] | None:
    """GET a JSON resource; return None when the request fails."""
    try:
        response = requests.get(url, params=params, timeout=REQUEST_TIMEOUT)
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict):
            print("A API retornou um formato inesperado.")
            return None
        return payload
    except requests.exceptions.Timeout:
        print("A consulta demorou demais. Tente novamente.")
    except requests.exceptions.HTTPError as error:
        status = error.response.status_code if error.response is not None else "desconhecido"
        print(f"A API retornou um erro HTTP ({status}).")
    except requests.exceptions.RequestException as error:
        print(f"Nao foi possivel conectar a API: {error}")
    except ValueError:
        print("A API retornou uma resposta que nao e JSON valido.")
    return None
