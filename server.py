"""Small dependency-free backend for authorized property feeds and partner APIs.

The server deliberately accepts only configured endpoints. It does not scrape portals,
and it never returns credentials to the browser.
"""

from __future__ import annotations

import json
import os
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
TIMEOUT = float(os.getenv("REQUEST_TIMEOUT_SECONDS", "8"))
CACHE_TTL = int(os.getenv("CACHE_TTL_SECONDS", "60"))
_cache: dict[str, tuple[float, list[dict[str, Any]]]] = {}


def env_file() -> None:
    """Load a tiny .env file without adding a dependency; real env vars win."""
    path = ROOT / ".env"
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def as_number(value: Any) -> float | None:
    try:
        if value is None or value == "":
            return None
        return float(str(value).replace(".", "").replace(",", "."))
    except (TypeError, ValueError):
        return None


def first(item: dict[str, Any], *keys: str, default: Any = None) -> Any:
    for key in keys:
        value = item.get(key)
        if value not in (None, ""):
            return value
    return default


def normalize(item: dict[str, Any], source: str) -> dict[str, Any]:
    """Normalize common feed/API shapes into the fields consumed by the UI."""
    price = as_number(first(item, "price", "valor", "salePrice", "rentPrice", default=0)) or 0
    bedrooms = int(as_number(first(item, "bedrooms", "quartos", "rooms", default=0)) or 0)
    return {
        "id": str(first(item, "id", "code", "codigo", "reference", default=f"{source}-{abs(hash(json.dumps(item, sort_keys=True)))}")),
        "type": first(item, "type", "propertyType", "tipo", default="Imóvel"),
        "title": first(item, "title", "name", "titulo", default="Imóvel em Brasília"),
        "location": first(item, "location", "address", "endereco", "neighborhood", "bairro", default="Brasília · DF"),
        "price": price,
        "priceLabel": first(item, "priceLabel", "formattedPrice", "precoFormatado", default=f"R$ {price:,.0f}"),
        "bedrooms": bedrooms,
        "baths": int(as_number(first(item, "baths", "bathrooms", "banheiros", default=0)) or 0),
        "area": first(item, "area", "areaM2", "metragem", default="—"),
        "source": first(item, "source", "portal", "provider", default=source),
        "operation": first(item, "operation", "transactionType", "negocio", default="comprar"),
        "image": first(item, "image", "imageUrl", "photo", default="image-1"),
        "tag": first(item, "tag", "badge", default="Atualizado"),
        "url": first(item, "url", "link", "listingUrl", default=""),
    }


def extract_items(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [item for item in payload if isinstance(item, dict)]
    if not isinstance(payload, dict):
        return []
    for key in ("items", "results", "properties", "listings", "imoveis", "data"):
        value = payload.get(key)
        if isinstance(value, list):
            return [item for item in value if isinstance(item, dict)]
    return []


def fetch_json(url: str, headers: dict[str, str] | None = None) -> Any:
    request = Request(url, headers={"Accept": "application/json", **(headers or {})})
    with urlopen(request, timeout=TIMEOUT) as response:
        return json.loads(response.read().decode("utf-8"))


def configured_sources(query: dict[str, str]) -> tuple[list[dict[str, Any]], list[str]]:
    items: list[dict[str, Any]] = []
    providers: list[str] = []
    common_headers = {}
    token = os.getenv("PARTNER_API_TOKEN", "").strip()
    if token:
        common_headers["Authorization"] = f"Bearer {token}"

    feed_urls = [url.strip() for url in os.getenv("PROPERTY_FEED_URLS", "").split(",") if url.strip()]
    for feed_url in feed_urls:
        try:
            source = urlparse(feed_url).netloc or "Feed autorizado"
            payload = fetch_json(feed_url, common_headers)
            items.extend(normalize(item, source) for item in extract_items(payload))
            providers.append(source)
        except Exception as exc:  # keep one unavailable provider from breaking the search
            print(f"[feed:{urlparse(feed_url).netloc}] indisponível: {type(exc).__name__}")

    api_url = os.getenv("PARTNER_API_URL", "").strip()
    if api_url:
        try:
            params = {key: value for key, value in query.items() if value and value != "todos"}
            separator = "&" if "?" in api_url else "?"
            payload = fetch_json(f"{api_url}{separator}{urlencode(params)}", common_headers)
            source = urlparse(api_url).netloc or "API parceira"
            items.extend(normalize(item, source) for item in extract_items(payload))
            providers.append(source)
        except Exception as exc:
            print(f"[partner-api:{urlparse(api_url).netloc}] indisponível: {type(exc).__name__}")
    return items, providers


def search(query: dict[str, str]) -> tuple[list[dict[str, Any]], list[str]]:
    key = urlencode(sorted(query.items()))
    cached = _cache.get(key)
    if cached and time.time() - cached[0] < CACHE_TTL:
        return cached[1], ["cache"]
    items, providers = configured_sources(query)
    _cache[key] = (time.time(), items)
    return items[:48], providers


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        origin = os.getenv("FRONTEND_ORIGIN", "http://127.0.0.1:4173")
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")
        super().end_headers()

    def json_response(self, payload: dict[str, Any], status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self.json_response({"ok": True, "configuredFeeds": bool(os.getenv("PROPERTY_FEED_URLS")), "configuredPartnerApi": bool(os.getenv("PARTNER_API_URL"))})
            return
        if parsed.path == "/api/search":
            query = {key: values[0] for key, values in parse_qs(parsed.query).items() if values}
            items, providers = search(query)
            self.json_response({"items": items, "providers": providers, "live": bool(providers)})
            return
        super().do_GET()


if __name__ == "__main__":
    env_file()
    port = int(os.getenv("PORT", "4173"))
    os.chdir(ROOT)
    print(f"Achou DF em http://127.0.0.1:{port} — fontes autorizadas configuradas: {bool(os.getenv('PROPERTY_FEED_URLS') or os.getenv('PARTNER_API_URL'))}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
