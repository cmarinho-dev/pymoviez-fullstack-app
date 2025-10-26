import os
import sys
import logging
import webview
from core.api_bridge import Api
from core import database  # opcional

# Suprimir logs ruidosos do pywebview (opcional)
logging.getLogger("pywebview").setLevel(logging.ERROR)

def resource_path(relative_path):
    """Caminho robusto para recursos (funciona com PyInstaller)."""
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)

def main():
    try:
        database.init_db()
    except Exception:
        pass

    api = Api()

    html_path = resource_path(os.path.join("web", "index.html"))
    url = f"file://{html_path}"

    window = webview.create_window(
        "🎬 PyMoviez",
        url=url,
        js_api=api,
        width=1100,
        height=740,
        min_size=(700, 500)
    )
    api.window = window

    webview.start(debug=False)

if __name__ == "__main__":
    main()
