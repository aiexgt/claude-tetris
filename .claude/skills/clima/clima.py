#!/usr/bin/env python3
"""Clima actual desde Open-Meteo. Uso: clima.py [ciudad[, país]]"""

import json
import subprocess
import sys
from urllib.parse import urlencode

# Ubicación por defecto
MIXCO = {"name": "Mixco", "country": "Guatemala", "latitude": 14.6333, "longitude": -90.6064}

# Códigos WMO
ESTADOS = {
    0: "despejado", 1: "mayormente despejado", 2: "parcialmente nublado", 3: "nublado",
    45: "niebla", 48: "niebla con escarcha",
    51: "llovizna ligera", 53: "llovizna", 55: "llovizna intensa",
    56: "llovizna helada", 57: "llovizna helada intensa",
    61: "lluvia ligera", 63: "lluvia", 65: "lluvia fuerte",
    66: "lluvia helada", 67: "lluvia helada fuerte",
    71: "nevada ligera", 73: "nevada", 75: "nevada fuerte", 77: "granos de nieve",
    80: "chubascos ligeros", 81: "chubascos", 82: "chubascos fuertes",
    85: "chubascos de nieve", 86: "chubascos de nieve fuertes",
    95: "tormenta eléctrica", 96: "tormenta con granizo", 99: "tormenta con granizo fuerte",
}


def pedir(url, params):
    # curl usa los certificados del sistema; el Python de macOS a veces no
    salida = subprocess.run(
        ["curl", "-sSf", "--max-time", "20", f"{url}?{urlencode(params)}"],
        capture_output=True, text=True,
    )
    if salida.returncode != 0:
        sys.exit(f"Error al consultar Open-Meteo: {salida.stderr.strip()}")
    return json.loads(salida.stdout)


def buscar(consulta):
    ciudad, _, pais = (parte.strip() for parte in consulta.partition(","))
    datos = pedir("https://geocoding-api.open-meteo.com/v1/search",
                  {"name": ciudad, "count": 20, "language": "es"})
    for lugar in datos.get("results", []):
        if not pais or pais.casefold() in lugar.get("country", "").casefold():
            return lugar
    sys.exit(f"No se encontró la ubicación: {consulta}")


def main():
    consulta = " ".join(sys.argv[1:]).strip()
    lugar = buscar(consulta) if consulta else MIXCO
    actual = pedir("https://api.open-meteo.com/v1/forecast", {
        "latitude": lugar["latitude"],
        "longitude": lugar["longitude"],
        "current": "temperature_2m,apparent_temperature,relative_humidity_2m,"
                   "precipitation,weather_code,wind_speed_10m",
        "timezone": "auto",
    })["current"]

    nombre = ", ".join(filter(None, [lugar["name"], lugar.get("admin1"), lugar.get("country")]))
    fecha, hora = actual["time"].split("T")
    estado = ESTADOS.get(actual["weather_code"], f"código {actual['weather_code']}")
    print(f"{nombre} ({fecha} {hora}): {actual['temperature_2m']} °C "
          f"(sensación {actual['apparent_temperature']} °C), {estado}, "
          f"humedad {actual['relative_humidity_2m']} %, "
          f"viento {actual['wind_speed_10m']} km/h, "
          f"precipitación {actual['precipitation']} mm")


if __name__ == "__main__":
    main()
