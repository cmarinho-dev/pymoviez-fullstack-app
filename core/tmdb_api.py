from tmdbv3api import TMDb, Movie

tmdb = TMDb()
# Adicione sua chave de API aqui
tmdb.api_key = "CHAVE_API_TMDb"
tmdb.language = "pt-BR"
tmdb.debug = False

movie = Movie()
import urllib.request
import json

def _safe_year(release_date):
    if isinstance(release_date, str) and len(release_date) >= 4:
        return release_date[:4]
    if release_date:
        return str(release_date)
    return "N/A"

def _to_movie_dict(m):
    return {
        "id": int(m.id) if getattr(m, "id", None) is not None else 0,
        "titulo": str(getattr(m, "title", "") or "Sem título"),
        "ano": _safe_year(getattr(m, "release_date", None)),
        "sinopse": str(getattr(m, "overview", "") or "Sem sinopse disponível."),
        "nota": float(getattr(m, "vote_average", 0) or 0.0),
        "poster": f"https://image.tmdb.org/t/p/w500{m.poster_path}" if getattr(m, "poster_path", None) else ""
    }


def _fetch_json_url(url, timeout=6):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            data = json.load(resp)
            return data
    except Exception:
        return {}


def get_movie_details(movie_id, country="BR"):
    """
    Retorna detalhes completos de um filme (inclui imdb_id e provedores por país).
    Usa o wrapper para obter detalhes principais e faz chamadas diretas para
    external_ids e watch/providers porque o wrapper pode não cobrir tudo.
    """
    try:
        m = movie.details(movie_id)
    except Exception:
        return {}

    details = {
        "id": int(getattr(m, "id", 0) or 0),
        "titulo": str(getattr(m, "title", "") or "Sem título"),
        "ano": _safe_year(getattr(m, "release_date", None)),
        "release_date": getattr(m, "release_date", ""),
        "sinopse": str(getattr(m, "overview", "") or "Sem sinopse disponível."),
        "nota": float(getattr(m, "vote_average", 0) or 0.0),
        "poster": f"https://image.tmdb.org/t/p/w500{m.poster_path}" if getattr(m, "poster_path", None) else "",
        "runtime": int(getattr(m, "runtime", 0) or 0),
        "homepage": getattr(m, "homepage", "") or "",
        "tagline": getattr(m, "tagline", "") or "",
        "genres": [g.get("name") if isinstance(g, dict) else getattr(g, "name", None) for g in getattr(m, "genres", []) if (g and (g.get("name") if isinstance(g, dict) else getattr(g, "name", None)))],
    }

    try:
        url_ext = f"https://api.themoviedb.org/3/movie/{details['id']}/external_ids?api_key={tmdb.api_key}"
        ext = _fetch_json_url(url_ext)
        imdb_id = ext.get("imdb_id") if isinstance(ext, dict) else None
        details["imdb_id"] = imdb_id or ""
    except Exception:
        details["imdb_id"] = ""

    try:
        url_prov = f"https://api.themoviedb.org/3/movie/{details['id']}/watch/providers?api_key={tmdb.api_key}"
        prov = _fetch_json_url(url_prov)
        results = prov.get("results", {}) if isinstance(prov, dict) else {}
        country = country.upper() if country else "BR"
        cinfo = results.get(country, {}) if isinstance(results, dict) else {}

        def names_for(key):
            arr = cinfo.get(key, []) if isinstance(cinfo, dict) else []
            out = []
            for p in arr:
                if isinstance(p, dict):
                    name = p.get("provider_name") or p.get("name")
                    if name:
                        out.append(name)
            return out

        details["providers"] = {
            "country": country,
            "flatrate": names_for("flatrate"),
            "rent": names_for("rent"),
            "buy": names_for("buy"),
        }
    except Exception:
        details["providers"] = {"country": country, "flatrate": [], "rent": [], "buy": []}

    return details

def search_movie(query, limit=10):
    """
    Busca por query e retorna até `limit` filmes (lista de dicionários simples).
    """
    results = movie.search(query)
    movies = []
    for m in results:
        if len(movies) >= limit:
            break
        if not getattr(m, "poster_path", None):
            continue
        movies.append(_to_movie_dict(m))
    return movies

def get_popular_movies(limit=10):
    """
    Retorna os filmes populares (top `limit`) do momento.
    """
    populares = movie.popular()
    movies = []
    for i, m in enumerate(populares):
        if i >= limit:
            break
        movies.append(_to_movie_dict(m))
    return movies
