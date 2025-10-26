# core/database.py
import sqlite3
from datetime import datetime

DB_FILE = "movies.db"

def init_db():
    """Inicializa o banco de dados com as tabelas necessárias."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS filmes (
            id INTEGER PRIMARY KEY,
            titulo TEXT,
            ano TEXT,
            sinopse TEXT,
            nota REAL,
            poster TEXT,
            data_adicionado DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS favoritos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filme_id INTEGER NOT NULL,
            data_favoritado DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (filme_id) REFERENCES filmes(id) ON DELETE CASCADE,
            UNIQUE(filme_id)
        )
    ''')
    
    conn.commit()
    conn.close()

def save_movie(movie):
    """Salva um filme no banco de dados."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute('''
        INSERT OR REPLACE INTO filmes (id, titulo, ano, sinopse, nota, poster)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (
        movie.get("id"),
        movie.get("titulo"),
        movie.get("ano"),
        movie.get("sinopse"),
        movie.get("nota"),
        movie.get("poster")
    ))
    conn.commit()
    conn.close()

def list_movies():
    """Lista todos os filmes salvos."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute("SELECT id, titulo, ano, nota, poster FROM filmes ORDER BY nota DESC")
    rows = cur.fetchall()
    conn.close()
    return rows

def add_favorite(movie_id):
    """Adiciona um filme aos favoritos."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    
    try:
        cur.execute("SELECT id FROM filmes WHERE id = ?", (movie_id,))
        if not cur.fetchone():
            conn.close()
            return False, "Filme não encontrado no banco de dados"
        
        cur.execute('''
            INSERT OR IGNORE INTO favoritos (filme_id)
            VALUES (?)
        ''', (movie_id,))
        
        if cur.rowcount > 0:
            conn.commit()
            conn.close()
            return True, "Filme adicionado aos favoritos"
        else:
            conn.close()
            return False, "Filme já está nos favoritos"
            
    except Exception as e:
        conn.close()
        return False, f"Erro ao adicionar favorito: {str(e)}"

def remove_favorite(movie_id):
    """Remove um filme dos favoritos."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    
    try:
        cur.execute("DELETE FROM favoritos WHERE filme_id = ?", (movie_id,))
        
        if cur.rowcount > 0:
            conn.commit()
            conn.close()
            return True, "Filme removido dos favoritos"
        else:
            conn.close()
            return False, "Filme não estava nos favoritos"
            
    except Exception as e:
        conn.close()
        return False, f"Erro ao remover favorito: {str(e)}"

def is_favorite(movie_id):
    """Verifica se um filme está nos favoritos."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    
    cur.execute("SELECT 1 FROM favoritos WHERE filme_id = ?", (movie_id,))
    result = cur.fetchone() is not None
    conn.close()
    return result

def get_favorites():
    """Retorna todos os filmes favoritos."""
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    
    cur.execute('''
        SELECT f.id, f.titulo, f.ano, f.nota, f.poster, fav.data_favoritado
        FROM filmes f
        INNER JOIN favoritos fav ON f.id = fav.filme_id
        ORDER BY fav.data_favoritado DESC
    ''')
    
    rows = cur.fetchall()
    conn.close()
    return rows

def toggle_favorite(movie_id):
    """Alterna o status de favorito de um filme."""
    if is_favorite(movie_id):
        return remove_favorite(movie_id)
    else:
        return add_favorite(movie_id)
