"""Execute python web.py e abra http://127.0.0.1:5182/."""
import json
import requests
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock
from urllib.parse import parse_qs, urlsplit

from config import BASE_DIR, WEATHER_URL, FORECAST_DAYS, REQUEST_TIMEOUT
from services.weather import CURRENT_VARIABLES, DAILY_VARIABLES
from services.http_client import get_json
from services.geocoding import search_cities
from analysis.temperature import analyze_temperatures
from utils.weather_codes import WEATHER_DESCRIPTIONS
from storage.history import read_history, save_consultation

from datetime import datetime, timedelta, timezone
from time import monotonic

_alert_lock = Lock()
_alert_cache = (0, None)


def _bulletins():
    global _alert_cache
    with _alert_lock:
        expires, data = _alert_cache
        if monotonic() >= expires:
            data = get_json("https://apiprevmet3.inmet.gov.br/avisos/ativos", {})
            if not data or not all(isinstance(data.get(k), list) for k in ("hoje", "futuro")):
                return None
            _alert_cache = (monotonic() + 180, data)
        return data["hoje"] + data["futuro"]


def _inside_ring(ring, x, y):
    # GeoJSON uses longitude first. Count crossings of a ray to the east.
    if len(ring) < 4 or ring[0] != ring[-1]:
        raise ValueError("Invalid polygon")
    inside = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        if (ay > y) != (by > y):
            crossing = ax + (y - ay) * (bx - ax) / (by - ay)
            if x < crossing:
                inside = not inside
    return inside


def _covers(shape, lon, lat):
    polygons = shape["coordinates"]
    if shape["type"] == "Polygon":
        polygons = [polygons]
    elif shape["type"] != "MultiPolygon" or not polygons:
        raise ValueError("Unsupported geometry")
    return any(_inside_ring(rings[0], lon, lat)
               and not any(_inside_ring(hole, lon, lat) for hole in rings[1:])
               for rings in polygons)


def alerts(lat, lon):
    """Current and upcoming INMET warnings intersecting the requested point."""
    records = _bulletins()
    if records is None:
        return None
    now = datetime.now(timezone(timedelta(hours=-3))).replace(tzinfo=None, second=0, microsecond=0)
    items = []
    partial = False
    for record in records:
        try:
            end = datetime.strptime(record["fim"], "%Y-%m-%d %H:%M")
            if record["encerrado"] or end < now:
                continue
            if not _covers(json.loads(record["poligono"]), lon, lat):
                continue
            start = datetime.strptime(record["inicio"], "%Y-%m-%d %H:%M")
            items.append({"_date": start, "id": int(record["id"]), "title": record["descricao"],
                          "severity": record["severidade"], "start": start.strftime("%d/%m %H:%M"),
                          "end": end.strftime("%d/%m %H:%M")})
        except (KeyError, ValueError, TypeError, IndexError, OverflowError):
            partial = True
    items.sort(key=lambda item: item["_date"])
    for item in items:
        del item["_date"]
    return {"items": items, "partial": partial}


lock = Lock()

STATIC = {"/": ("index.html", "text/html"),
          "/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json")}
for name in ("dashboard.js", "extras.js", "map.js", "install.js", "sw.js"):
    STATIC["/" + name] = (name, "text/javascript")
for name in ("icon-192.png", "icon-512.png"):
    STATIC["/" + name] = (name, "image/png")


def region(lat, lon):
    points = [(max(-90, min(90, lat + y)), (lon + x + 180) % 360 - 180)
              for y in (-0.35, 0, 0.35) for x in (-0.35, 0, 0.35)]
    try:
        response = requests.get(WEATHER_URL, params={
            "latitude": ",".join(f"{y:.4f}" for y, _ in points),
            "longitude": ",".join(f"{x:.4f}" for _, x in points),
            "current": "temperature_2m,wind_speed_10m,precipitation",
            "forecast_days": 1,
        }, timeout=REQUEST_TIMEOUT)
        response.raise_for_status()
        data = response.json()
        if isinstance(data, list) and len(data) == len(points):
            return data
    except (requests.RequestException, ValueError):
        return None


def extra(path, lat, lon):
    coords = dict(latitude=lat, longitude=lon, timezone="auto")
    if path == "/region":
        return region(lat, lon)
    if path == "/alerts":
        return alerts(lat, lon)
    if path == "/air":
        return get_json("https://air-quality-api.open-meteo.com/v1/air-quality",
                        dict(coords, current="pm2_5,pm10,ozone,nitrogen_dioxide,european_aqi"))
    if path == "/past":
        return get_json(WEATHER_URL, dict(coords, past_days=30, forecast_days=1,
                        daily="temperature_2m_max,temperature_2m_min,precipitation_sum"))


def forecast(city):
    data = get_json(WEATHER_URL, {
        "latitude": city["latitude"], "longitude": city["longitude"],
        "current": CURRENT_VARIABLES + ",is_day,cloud_cover,pressure_msl,wind_direction_10m,wind_gusts_10m,dew_point_2m",
        "daily": DAILY_VARIABLES + ",sunrise,sunset,uv_index_max,wind_speed_10m_max,daylight_duration,precipitation_hours",
        "hourly": ("temperature_2m,precipitation_probability,wind_speed_10m,weather_code,is_day,"
                   "visibility,uv_index,relative_humidity_2m,precipitation,apparent_temperature"),
        "forecast_days": FORECAST_DAYS, "timezone": "auto",
    })
    if data and all(data.get(key, {}).get("time") for key in ("current", "daily", "hourly")):
        return dict(data, stats=analyze_temperatures(data), descriptions=WEATHER_DESCRIPTIONS)


class Dashboard(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Avoid logging city searches.

    def reply(self, value, status=200, mime="application/json"):
        body = value if isinstance(value, bytes) else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime if mime.startswith("image/") else mime + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        return self.headers.get("Host") in ("127.0.0.1:5182", "localhost:5182")

    def do_GET(self):
        if not self.allowed():
            return self.reply(None, 403)
        url = urlsplit(self.path)
        if url.path in STATIC:
            name, mime = STATIC[url.path]
            return self.reply((BASE_DIR / name).read_bytes(), mime=mime)
        if url.path == "/cities":
            q = parse_qs(url.query).get("q", [""])[0].strip()
            return self.reply(search_cities(q) if 2 <= len(q) <= 100 else [])
        if url.path == "/history":
            with lock:
                return self.reply(read_history()[-10:][::-1])
        self.reply(None, 404)

    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin") != "http://" + self.headers["Host"]:
            return self.reply(None, 403)
        if self.path not in ("/forecast", "/consult", "/alerts", "/region", "/air", "/past"):
            return self.reply(None, 404)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 4096:
                raise ValueError
            item = json.loads(self.rfile.read(size))
            lat, lon = float(item["latitude"]), float(item["longitude"])
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise ValueError
            city = dict(name=item["name"], admin1=item["admin1"], country="Brasil",
                        latitude=lat, longitude=lon)
            for field in (city["name"], city["admin1"]):
                if not isinstance(field, str) or not field.strip() or field.strip()[0] in "=+-@":
                    raise ValueError
        except (KeyError, TypeError, ValueError, OverflowError):
            return self.reply(None, 400)
        if self.path not in ("/forecast", "/consult"):
            data = extra(self.path, lat, lon)
            return self.reply(data, 200 if data is not None else 502)
        data = forecast(city)
        if not data:
            return self.reply(None, 502)
        if self.path == "/consult":
            try:
                with lock:
                    save_consultation(city, data)
            except OSError:
                data["save_failed"] = True
        self.reply(data)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 5182), Dashboard) as server:
        print("Isobara em http://127.0.0.1:5182/")
        server.serve_forever()
