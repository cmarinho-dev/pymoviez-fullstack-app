from core import tmdb_api
from core import database
import threading

class Api:
    def __init__(self, window=None):
        self.window = window
        self.js_ready = False

    def init_js_ready(self):
        """Chamado do JS quando a UI estiver pronta."""
        self.js_ready = True
        return "JS connected"

    def search_movie(self, query):
        """API chamada pelo JS para buscar filmes pela query."""
        if not query:
            return []
        results = tmdb_api.search_movie(query, limit=24)
        for m in results:
            database.save_movie(m)
        return results

    def get_popular(self):
        """Retorna filmes populares (Top)."""
        results = tmdb_api.get_popular_movies(limit=12)
        for m in results:
            database.save_movie(m)
        return results

    def get_movie_details(self, movie_id):
        """Retorna detalhes completos de um filme (usado pelo frontend para modal)."""
        try:
            mid = int(movie_id)
        except Exception:
            return {}
        details = tmdb_api.get_movie_details(mid, country="BR")
        return details

    def open_url(self, url):
        """Abre uma URL no navegador externo do sistema (usado pelo frontend)."""
        try:
            import webbrowser

            if not url:
                return False
            u = str(url)
            webbrowser.open(u, new=2)
            return True
        except Exception:
            return False

    def add_favorite(self, movie_id):
        """Adiciona um filme aos favoritos."""
        try:
            mid = int(movie_id)
            success, message = database.add_favorite(mid)
            return {"success": success, "message": message}
        except Exception as e:
            return {"success": False, "message": f"Erro: {str(e)}"}

    def remove_favorite(self, movie_id):
        """Remove um filme dos favoritos."""
        try:
            mid = int(movie_id)
            success, message = database.remove_favorite(mid)
            return {"success": success, "message": message}
        except Exception as e:
            return {"success": False, "message": f"Erro: {str(e)}"}

    def toggle_favorite(self, movie_id):
        """Alterna o status de favorito de um filme."""
        try:
            mid = int(movie_id)
            success, message = database.toggle_favorite(mid)
            return {"success": success, "message": message}
        except Exception as e:
            return {"success": False, "message": f"Erro: {str(e)}"}

    def is_favorite(self, movie_id):
        """Verifica se um filme está nos favoritos."""
        try:
            mid = int(movie_id)
            return database.is_favorite(mid)
        except Exception:
            return False

    def get_favorites(self):
        """Retorna todos os filmes favoritos."""
        try:
            favorites = database.get_favorites()
            return [{
                "id": row[0],
                "titulo": row[1],
                "ano": row[2],
                "nota": row[3],
                "poster": row[4],
                "data_favoritado": row[5]
            } for row in favorites]
        except Exception as e:
            return []

    def ping(self):
        return "pong"
