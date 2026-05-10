/* ─── STATE ──────────────────────────────────────────────────── */
let allPerfumes = [];
let editingId = null;
let deleteId = null;
let searchTimeout;

/* ─── INIT ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  loadPerfumes();

  // Add new
  document.getElementById('openAddModal').addEventListener('click', () => openForm());

  // Search
  document.getElementById('adminSearch').addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(filterTable, 250);
  });

  // Form
  document.getElementById('perfumeForm').addEventListener('submit', handleSubmit);
  document.getElementById('modalClose').addEventListener('click', closeForm);
  document.getElementById('cancelBtn').addEventListener('click', closeForm);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target.id === 'modalOverlay') closeForm();
  });

  // Delete confirm
  document.getElementById('cancelDelete').addEventListener('click', () => closeDeleteModal());
  document.getElementById('confirmDelete').addEventListener('click', handleDelete);
  document.getElementById('deleteOverlay').addEventListener('click', e => {
    if (e.target.id === 'deleteOverlay') closeDeleteModal();
  });

  // Image upload
  setupImageUpload();

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeForm(); closeDeleteModal(); }
  });
});

/* ─── DATA ───────────────────────────────────────────────────── */
async function loadPerfumes() {
  try {
    const res = await fetch('/api/perfumes');
    allPerfumes = await res.json();
    renderTable(allPerfumes);
    updateStats(allPerfumes);
  } catch {
    showToast('Error cargando productos', 'error');
  }
}

function filterTable() {
  const q = document.getElementById('adminSearch').value.toLowerCase();
  const filtered = allPerfumes.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q)
  );
  renderTable(filtered);
}

/* ─── STATS ──────────────────────────────────────────────────── */
function updateStats(perfumes) {
  document.getElementById('statTotal').textContent = perfumes.length;
  const avg = perfumes.length
    ? (perfumes.reduce((s, p) => s + p.price, 0) / perfumes.length).toFixed(0)
    : 0;
  document.getElementById('statAvg').textContent = `$${avg}`;
  document.getElementById('statLow').textContent = perfumes.filter(p => p.stock > 0 && p.stock <= 5).length;
  document.getElementById('statOut').textContent = perfumes.filter(p => p.stock <= 0).length;
}

/* ─── TABLE ──────────────────────────────────────────────────── */
function renderTable(perfumes) {
  document.getElementById('adminCount').textContent = perfumes.length;
  const tbody = document.getElementById('tableBody');

  if (!perfumes.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:60px;color:var(--text-muted)">Sin productos</td></tr>`;
    return;
  }

  tbody.innerHTML = perfumes.map(p => {
    const s = stockBadge(p.stock);
    return `
      <tr>
        <td>
          <img class="table-thumb" src="${p.image}" alt="${p.name}"
               onerror="this.src='/images/default-perfume.jpg'">
        </td>
        <td><div class="table-name">${p.name}</div></td>
        <td><div class="table-price">$${p.price.toFixed(2)}</div></td>
        <td><span class="stock-badge ${s.cls}">${s.label}</span></td>
        <td><div class="table-desc">${p.description || '—'}</div></td>
        <td>
          <div class="action-btns">
            <button class="action-btn edit" onclick="openForm('${p.id}')">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Editar
            </button>
            <button class="action-btn del" onclick="askDelete('${p.id}')">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              Borrar
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function stockBadge(stock) {
  if (stock <= 0) return { label: 'Agotado', cls: 'stock-out' };
  if (stock <= 5) return { label: `${stock} uds.`, cls: 'stock-low' };
  return { label: `${stock} uds.`, cls: 'stock-ok' };
}

/* ─── FORM ───────────────────────────────────────────────────── */
function openForm(id = null) {
  editingId = id;
  const form = document.getElementById('perfumeForm');
  form.reset();
  resetImagePreview();

  if (id) {
    const p = allPerfumes.find(x => x.id === id);
    if (!p) return;
    document.getElementById('formTitle').textContent = 'Editar Perfume';
    document.getElementById('perfumeId').value = p.id;
    document.getElementById('fname').value = p.name;
    document.getElementById('fprice').value = p.price;
    document.getElementById('fstock').value = p.stock;
    document.getElementById('fdescription').value = p.description || '';
    document.getElementById('fnotes').value = p.notes || '';

    // Show current image
    if (p.image) {
      const preview = document.getElementById('imagePreview');
      preview.innerHTML = `<img src="${p.image}" onerror="this.src='/images/default-perfume.jpg'"><small>Haz clic para cambiar la imagen</small>`;
    }
  } else {
    document.getElementById('formTitle').textContent = 'Nuevo Perfume';
    document.getElementById('perfumeId').value = '';
  }

  document.getElementById('modalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
  document.getElementById('fname').focus();
}

function closeForm() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
  editingId = null;
}

async function handleSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = 'Guardando…';

  const formData = new FormData(e.target);
  const id = document.getElementById('perfumeId').value;

  try {
    const url = id ? `/api/perfumes/${id}` : '/api/perfumes';
    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, { method, body: formData });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al guardar');
    }

    showToast(id ? 'Perfume actualizado ✓' : 'Perfume creado ✓', 'success');
    closeForm();
    await loadPerfumes();
  } catch (err) {
    showToast(err.message || 'Error al guardar', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg> Guardar`;
  }
}

/* ─── DELETE ─────────────────────────────────────────────────── */
function askDelete(id) {
  deleteId = id;
  document.getElementById('deleteOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
  document.getElementById('deleteOverlay').classList.remove('active');
  document.body.style.overflow = '';
  deleteId = null;
}

async function handleDelete() {
  if (!deleteId) return;
  try {
    const res = await fetch(`/api/perfumes/${deleteId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Error al eliminar');
    showToast('Perfume eliminado', 'success');
    closeDeleteModal();
    await loadPerfumes();
  } catch {
    showToast('Error al eliminar', 'error');
  }
}

/* ─── IMAGE UPLOAD ───────────────────────────────────────────── */
function setupImageUpload() {
  const area = document.getElementById('imageUploadArea');
  const input = document.getElementById('imageInput');

  input.addEventListener('change', () => {
    if (input.files[0]) previewImage(input.files[0]);
  });

  area.addEventListener('dragover', e => {
    e.preventDefault();
    area.classList.add('dragging');
  });

  area.addEventListener('dragleave', () => area.classList.remove('dragging'));

  area.addEventListener('drop', e => {
    e.preventDefault();
    area.classList.remove('dragging');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      // Transfer to real input
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      previewImage(file);
    }
  });
}

function previewImage(file) {
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('imagePreview').innerHTML =
      `<img src="${e.target.result}"><small>Haz clic para cambiar</small>`;
  };
  reader.readAsDataURL(file);
}

function resetImagePreview() {
  document.getElementById('imagePreview').innerHTML = `
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
    <span>Haz clic o arrastra una imagen</span>
    <small>JPG, PNG, WebP — máx. 5MB</small>`;
  document.getElementById('imageInput').value = '';
}

/* ─── TOAST ──────────────────────────────────────────────────── */
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}
