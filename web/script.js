async function init() {
  try {
    await ensurePywebview().catch(() => {});
    if (
      window.pywebview &&
      pywebview.api &&
      typeof pywebview.api.init_js_ready === "function"
    ) {
      await pywebview.api.init_js_ready();
    }
  } catch (e) {
    console.error("Erro ao inicializar:", e);
  }
}

function ensurePywebview(timeout = 5000) {
  return new Promise((resolve, reject) => {
    if (window.pywebview && pywebview.api) {
      return resolve();
    }

    let finished = false;

    function onReady() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      window.removeEventListener("pywebviewready", onReady);
      if (window.pywebview && pywebview.api) resolve();
      else reject(new Error("pywebview present but api missing"));
    }

    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      window.removeEventListener("pywebviewready", onReady);
      if (window.pywebview && pywebview.api) return resolve();
      reject(new Error("pywebview not available within timeout"));
    }, timeout);

    window.addEventListener("pywebviewready", onReady);
  });
}

async function renderMovies(filmes) {
  const container = document.getElementById("results");
  if (!container) {
    console.error("Elemento #results não encontrado no HTML.");
    return;
  }
  container.innerHTML = "";

  const titulo = document.getElementById("tituloSecao");
  if (titulo) {
    titulo.textContent = filmes && filmes.length ? "Catálogo de Filmes" : "Resultados";
  }

  for (const f of filmes) {
    const tituloTxt =
      typeof f.titulo === "string"
        ? f.titulo
        : String(f.titulo || "Sem título");
    const anoTxt = typeof f.ano === "string" ? f.ano : String(f.ano || "N/A");
    const sinopseTxt =
      typeof f.sinopse === "string" ? f.sinopse : String(f.sinopse || "");
    const notaNum =
      typeof f.nota === "number" ? f.nota : parseFloat(f.nota) || 0;
    const poster =
      f.poster || "https://via.placeholder.com/300x450?text=Sem+Imagem";

    let isFav = false;
    try {
      if (window.pywebview && pywebview.api) {
        isFav = await pywebview.api.is_favorite(f.id);
      }
    } catch (e) {
      console.warn('Erro ao verificar favorito:', e);
    }

    const col = document.createElement("div");
    col.className = "col-md-3 mb-4";

    col.innerHTML = `
      <div class="card bg-dark text-light h-100 shadow-sm movie-card" data-id="${
        f.id
      }" role="button" tabindex="0">
        <div class="position-relative">
          <img src="${poster}" class="card-img-top" alt="${tituloTxt}">
          <button class="btn btn-sm favorite-btn position-absolute top-0 end-0 m-2" 
                  onclick="toggleFavorite(${f.id}, event)"
                  title="${isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}"
                  style="background: rgba(0,0,0,0.7); border: none; color: white; font-size: 1.2em;">
            ${isFav ? '❤️' : '🤍'}
          </button>
        </div>
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${tituloTxt}</h5>
          <p class="card-text text-muted">${anoTxt}</p>
          <p class="card-text small">${
            sinopseTxt.length > 100
              ? sinopseTxt.slice(0, 100) + "..."
              : sinopseTxt
          }</p>
          <div class="mt-auto d-flex justify-content-between align-items-center">
            <span class="badge bg-warning text-dark">⭐ ${notaNum.toFixed(
              1
            )}</span>
          </div>
        </div>
      </div>
    `;
    container.appendChild(col);
  }
}

async function openMovieDetails(movieId) {
  const modalEl = document.getElementById("movieDetailsModal");
  if (!modalEl) return;

  const posterEl = document.getElementById("movieModalPoster");
  const titleMain = document.getElementById("movieModalTitleMain");
  const meta = document.getElementById("movieModalMeta");
  const tagline = document.getElementById("movieModalTagline");
  const synopsis = document.getElementById("movieModalSynopsis");
  const extra = document.getElementById("movieModalExtra");
  const providers = document.getElementById("movieModalProviders");
  const imdbLink = document.getElementById("movieModalImdb");

  posterEl.src = "https://via.placeholder.com/300x450?text=Carregando...";
  titleMain.textContent = "Carregando...";
  meta.textContent = "";
  tagline.textContent = "";
  synopsis.textContent = "";
  extra.textContent = "";
  providers.innerHTML = "";
  imdbLink.href = "#";
  imdbLink.style.display = "none";

  try {
    if (window.bootstrap && typeof bootstrap.Modal === "function") {
      if (!modalEl.__bsInstance)
        modalEl.__bsInstance = new bootstrap.Modal(modalEl);
      modalEl.__bsInstance.show();
    }
  } catch (e) {
    console.warn("Bootstrap modal not available:", e);
  }

  try {
    if (
      !window.pywebview ||
      !pywebview.api ||
      typeof pywebview.api.get_movie_details !== "function"
    ) {
      await ensurePywebview(3000);
    }
    const d = await pywebview.api.get_movie_details(movieId);
    if (!d || !d.id) {
      titleMain.textContent = "Detalhes não encontrados.";
      return;
    }

    posterEl.src =
      d.poster || "https://via.placeholder.com/300x450?text=Sem+Imagem";
    titleMain.textContent = d.titulo || "Sem título";
    meta.textContent = `${d.ano || ""} ${
      d.runtime ? "• " + d.runtime + " min" : ""
    }`;
    tagline.textContent = d.tagline || "";
    synopsis.textContent = d.sinopse || "";
    extra.innerHTML = "";
    if (d.homepage) {
      try {
        const link = document.createElement("a");
        link.href = d.homepage;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = d.homepage;
        link.addEventListener("click", (ev) => {
          ev.preventDefault();
          if (
            window.pywebview &&
            pywebview.api &&
            typeof pywebview.api.open_url === "function"
          ) {
            try {
              pywebview.api.open_url(d.homepage);
              return;
            } catch (e) {
              console.warn(
                "pywebview.api.open_url failed, falling back to window.open",
                e
              );
            }
          }
          window.open(d.homepage, "_blank", "noopener");
        });
        extra.appendChild(document.createTextNode("Site: "));
        extra.appendChild(link);
      } catch (e) {
        extra.textContent = d.homepage;
      }
    }

    if (d.providers) {
      const parts = [];
      if (d.providers.flatrate && d.providers.flatrate.length)
        parts.push(
          `<strong>Streaming:</strong> ${d.providers.flatrate.join(", ")}`
        );
      if (d.providers.rent && d.providers.rent.length)
        parts.push(`<strong>Aluguel:</strong> ${d.providers.rent.join(", ")}`);
      if (d.providers.buy && d.providers.buy.length)
        parts.push(`<strong>Compra:</strong> ${d.providers.buy.join(", ")}`);
      providers.innerHTML = parts.length
        ? parts.join("<br>")
        : '<span class="text-secondary">Nenhuma informação de provedores para o país selecionado.</span>';
    }

    if (d.imdb_id) {
      imdbLink.href = `https://www.imdb.com/title/${d.imdb_id}`;
      imdbLink.style.display = "inline-block";
    } else {
      imdbLink.style.display = "none";
    }
  } catch (err) {
    console.error("Erro ao carregar detalhes:", err);
    titleMain.textContent = "Erro ao carregar detalhes.";
  }
}

async function fetchAndRenderPopular() {
  const container = document.getElementById("results");
  if (!container) return;
  hideVoltarButton();
  
  container.innerHTML = `<div class="text-center w-100 py-5">Carregando populares...</div>`;
  try {
    if (
      !window.pywebview ||
      !pywebview.api ||
      typeof pywebview.api.get_popular !== "function"
    ) {
      try {
        await ensurePywebview(3000);
      } catch (e) {
        console.warn("pywebview não disponível para carregar populares:", e);
        container.innerHTML = `<p class="text-center text-secondary">Integração com o backend ainda não está pronta. Tente novamente em alguns instantes.</p>`;
        return;
      }
    }

    const populares = await pywebview.api.get_popular();
    if (!populares || populares.length === 0) {
      container.innerHTML = `<p class="text-center text-secondary">Nenhum filme popular encontrado.</p>`;
      return;
    }
    
    const titulo = document.getElementById("tituloSecao");
    if (titulo) {
      titulo.textContent = "Catálogo de Filmes";
    }
    
    renderMovies(populares);
  } catch (e) {
    console.error("Erro ao carregar filmes populares:", e);
    container.innerHTML = `<p class="text-danger text-center">Erro ao carregar filmes populares${e}.</p>`;
  }
}

async function handleSearchClick() {
  const queryInput = document.getElementById("query");
  const container = document.getElementById("results");
  if (!queryInput || !container) return;

  const query = queryInput.value.trim();
  if (!query) {
    container.innerHTML = `<p class="text-center text-warning">Digite o nome de um filme.</p>`;
    return;
  }

  hideVoltarButton();

  container.innerHTML = `<div class="text-center w-100 py-5">Buscando "${query}"...</div>`;

  try {
    if (
      !window.pywebview ||
      !pywebview.api ||
      typeof pywebview.api.search_movie !== "function"
    ) {
      await ensurePywebview(3000);
    }
    const results = await pywebview.api.search_movie(query);
    if (!results || results.length === 0) {
      container.innerHTML = `<p class="text-center text-secondary">Nenhum filme encontrado para "${query}".</p>`;
      return;
    }
    
    const titulo = document.getElementById("tituloSecao");
    if (titulo) {
      titulo.textContent = "Resultados";
    }
    
    renderMovies(results);
  } catch (err) {
    console.error("Erro ao buscar:", err);
    container.innerHTML = `<p class="text-danger text-center">Erro ao buscar filmes.</p>`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  console.log("DOM carregado — iniciando integração PyWebView");
  init();

  try {
    await ensurePywebview(3000);
  } catch (e) {
    console.warn("pywebview não pronto no DOMContentLoaded:", e);
  }

  await fetchAndRenderPopular();

  const btnBuscar = document.getElementById("btnBuscar");
  const btnFavoritos = document.getElementById("btnFavoritos");
  const btnVoltar = document.getElementById("btnVoltar");
  const inputQuery = document.getElementById("query");

  if (btnBuscar) {
    btnBuscar.addEventListener("click", handleSearchClick);
  } else {
    console.warn("Botão #btnBuscar não encontrado. Verifique o HTML.");
  }

  if (btnFavoritos) {
    btnFavoritos.addEventListener("click", handleFavoritosClick);
  } else {
    console.warn("Botão #btnFavoritos não encontrado. Verifique o HTML.");
  }

  if (btnVoltar) {
    btnVoltar.addEventListener("click", handleVoltarClick);
  } else {
    console.warn("Botão #btnVoltar não encontrado. Verifique o HTML.");
  }

  if (inputQuery) {
    inputQuery.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        handleSearchClick();
      }
    });
  } else {
    console.warn("Input #query não encontrado. Verifique o HTML.");
  }

  const resultsContainer = document.getElementById("results");
  if (resultsContainer) {
    resultsContainer.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest("a")) return;
      const card = e.target.closest && e.target.closest(".movie-card");
      if (card && card.getAttribute) {
        const id = card.getAttribute("data-id");
        if (id) openMovieDetails(id);
      }
    });

    resultsContainer.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card =
          e.target &&
          e.target.classList &&
          e.target.classList.contains("movie-card")
            ? e.target
            : e.target.closest && e.target.closest(".movie-card");
        if (card) {
          const id = card.getAttribute("data-id");
          if (id) {
            e.preventDefault();
            openMovieDetails(id);
          }
        }
      }
    });
  }
});

async function handleFavoritosClick() {
  console.log('handleFavoritosClick chamado');
  const container = document.getElementById("results");
  if (!container) return;

  container.innerHTML = `<div class="text-center w-100 py-5">Carregando favoritos...</div>`;

  try {
    if (!window.pywebview || !pywebview.api) {
      console.log('pywebview não disponível, aguardando...');
      await ensurePywebview(3000);
    }

    console.log('Chamando pywebview.api.get_favorites...');
    const favoritos = await pywebview.api.get_favorites();
    console.log('Favoritos recebidos:', favoritos);
    
    if (!favoritos || favoritos.length === 0) {
      console.log('Nenhum favorito encontrado');
      container.innerHTML = `<p class="text-center text-secondary">Nenhum filme favorito encontrado.</p>`;
      showVoltarButton();
      return;
    }

    const titulo = document.getElementById("tituloSecao");
    if (titulo) {
      titulo.textContent = "Meus Favoritos";
    }

    showVoltarButton();

    console.log('Renderizando favoritos...');
    renderMovies(favoritos);
  } catch (error) {
    console.error("Erro ao carregar favoritos:", error);
    container.innerHTML = `<p class="text-danger text-center">Erro ao carregar favoritos.</p>`;
    showVoltarButton();
  }
}

async function handleVoltarClick() {
  console.log('handleVoltarClick chamado');
  
  hideVoltarButton();
  
  const inputQuery = document.getElementById("query");
  if (inputQuery) {
    inputQuery.value = "";
  }
  
  await fetchAndRenderPopular();
}

function showVoltarButton() {
  const btnVoltar = document.getElementById("btnVoltar");
  if (btnVoltar) {
    btnVoltar.style.display = "block";
  }
}

function hideVoltarButton() {
  const btnVoltar = document.getElementById("btnVoltar");
  if (btnVoltar) {
    btnVoltar.style.display = "none";
  }
}

async function toggleFavorite(movieId, event) {
    event.stopPropagation();
    
    console.log('toggleFavorite chamado para movieId:', movieId);
    
    try {
        if (!window.pywebview || !pywebview.api) {
            console.log('pywebview não disponível, aguardando...');
            await ensurePywebview(3000);
        }
        
        console.log('Chamando pywebview.api.toggle_favorite...');
        const result = await pywebview.api.toggle_favorite(movieId);
        console.log('Resultado do toggle_favorite:', result);
        
        if (result.success) {
            const button = event.target.closest('.favorite-btn');
            if (button) {
                const isFav = await pywebview.api.is_favorite(movieId);
                console.log('Status do favorito após toggle:', isFav);
                button.innerHTML = isFav ? '❤️' : '🤍';
                button.title = isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
            }
            showToast(result.message, 'success');
        } else {
            console.log('Erro no toggle_favorite:', result.message);
            showToast(result.message, 'error');
        }
    } catch (error) {
        console.error('Erro ao alterar favorito:', error);
        showToast('Erro ao alterar favorito', 'error');
    }
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
        color: white;
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.3s;
        font-size: 14px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.style.opacity = '1', 100);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => {
            if (document.body.contains(toast)) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

window.addEventListener("pywebviewready", () => {
  console.log("pywebviewready recebido");
});
