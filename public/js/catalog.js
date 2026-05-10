/* ─── STATE ──────────────────────────────────────────────────── */
let allPerfumes = [];
let searchTimeout;

/* ─── INIT ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  loadPerfumes();

  document.getElementById('searchInput').addEventListener('input', e => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => filterAndRender(), 300);
  });

  document.getElementById('sortSelect').addEventListener('change', () => {
    fetchPerfumes();
  });

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
});

/* ─── DATA FETCHING ──────────────────────────────────────────── */
async function loadPerfumes() {
  await fetchPerfumes();
}

async function fetchPerfumes() {
  const sort = document.getElementById('sortSelect').value;
  const params = new URLSearchParams();
  if (sort) params.set('sort', sort);

  try {
    const res = await fetch(`/api/perfumes?${params}`);
    allPerfumes = await res.json();
    filterAndRender();
  } catch (err) {
    showError();
  }
}

function filterAndRender() {
  const search = document.getElementById('searchInput').value.toLowerCase().trim();
  let filtered = allPerfumes;

  if (search) {
    filtered = allPerfumes.filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.description.toLowerCase().includes(search) ||
      (p.notes && p.notes.toLowerCase().includes(search))
    );
  }

  renderGrid(filtered);
  document.getElementById('resultsCount').textContent = filtered.length;
}

/* ─── RENDER GRID ────────────────────────────────────────────── */
function renderGrid(perfumes) {
  const grid = document.getElementById('perfumeGrid');

  if (!perfumes.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>Sin resultados</h3>
        <p>Intenta con otro término de búsqueda</p>
      </div>`;
    return;
  }

  grid.innerHTML = perfumes.map((p, i) => cardHTML(p, i)).join('');

  grid.querySelectorAll('.perfume-card').forEach(card => {
    card.addEventListener('click', () => openModal(card.dataset.id));
  });
}

function stockInfo(stock) {
  if (stock <= 0) return { label: 'Agotado', cls: 'stock-out' };
  if (stock <= 5) return { label: `Quedan ${stock}`, cls: 'stock-low' };
  return { label: 'Disponible', cls: 'stock-ok' };
}

function cardHTML(p, i) {
  const s = stockInfo(p.stock);
  const notesPreview = p.notes || 'Fragancia artesanal exclusiva';
  return `
    <article class="perfume-card" data-id="${p.id}" style="animation-delay:${i * 0.07}s">
      <div class="card-img">
        <img src="${p.image}" alt="${p.name}" loading="lazy"
             onerror="this.src='/images/default-perfume.jpg'">
        <div class="card-overlay"></div>
        <span class="card-stock-badge ${s.cls}">${s.label}</span>
      </div>
      <div class="card-body">
        <h3 class="card-name">${p.name}</h3>
        <p class="card-notes-preview">${notesPreview}</p>
        <div class="card-footer">
          <div class="card-price"><span>$</span>${p.price.toFixed(2)}</div>
          <div class="card-cta">
            Ver más
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </div>
        </div>
      </div>
    </article>`;
}

/* ─── MODAL ──────────────────────────────────────────────────── */
async function openModal(id) {
  const perfume = allPerfumes.find(p => p.id === id);
  if (!perfume) return;

  const s = stockInfo(perfume.stock);

  document.getElementById('modalBody').innerHTML = `
    <div class="modal-layout">
      <div class="modal-img">
        <img src="${perfume.image}" alt="${perfume.name}"
             onerror="this.src='/images/default-perfume.jpg'">
      </div>
      <div class="modal-info">
        <p class="modal-eyebrow">Parfum — Collection</p>
        <h2 class="modal-name">${perfume.name}</h2>
        <div class="modal-divider"></div>
        <div class="modal-price">$${perfume.price.toFixed(2)}</div>
        <p class="modal-price-label">Precio por unidad · USD</p>
        <div class="modal-stock ${s.cls}">
          <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor">
            <circle cx="4" cy="4" r="4"/>
          </svg>
          ${s.label}${perfume.stock > 0 ? ` · ${perfume.stock} unidades` : ''}
        </div>
        <p class="modal-description">${perfume.description || 'Fragancia de autor.'}</p>
        ${perfume.notes ? `
        <div class="modal-notes-section">
          <p class="modal-notes-title">Pirámide olfativa</p>
          <p class="modal-notes">${perfume.notes}</p>
        </div>` : ''}
      </div>
    </div>`;

  document.getElementById('modalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

function showError() {
  document.getElementById('perfumeGrid').innerHTML = `
    <div class="empty-state">
      <h3>Error de conexión</h3>
      <p>No se pudo cargar el catálogo. Intenta de nuevo.</p>
    </div>`;
}
