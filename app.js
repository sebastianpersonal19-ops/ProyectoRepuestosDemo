(() => {
  'use strict';
  const STORAGE_KEY = 'ruta-motor-practice-v1';
  const starterProducts = [
    { id: 'P-001', name: 'Pastillas de freno delanteras', category: 'Frenos', price: 48500, quantity: 10 },
    { id: 'P-002', name: 'Cadena reforzada 428', category: 'Transmisión', price: 72900, quantity: 5 },
    { id: 'P-003', name: 'Filtro de aceite universal', category: 'Motor', price: 18900, quantity: 0 },
    { id: 'P-004', name: 'Espejo retrovisor derecho', category: 'Accesorios', price: 32500, quantity: 8 }
  ];
  const $ = selector => document.querySelector(selector);
  const money = value => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
  const dateText = value => new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  let state;
  let toastTimer;
  function log(action, detail) {
    state.logs.unshift({ at: new Date().toISOString(), action, detail });
    state.logs = state.logs.slice(0, 100);
  }
  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.products) && Array.isArray(saved.requests) && Array.isArray(saved.logs)) return saved;
    } catch (_) { /* Unreadable browser data starts a fresh practice session. */ }
    return { products: starterProducts.map(item => ({ ...item })), requests: [], logs: [] };
  }
  function save() {
    InventoryRules.assertInventory(state.products);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (_) { showToast('No se pudieron guardar los cambios en este navegador.'); }
  }
  async function withStateLock(action) {
    const runWithFreshState = async () => {
      state = loadState();
      return action();
    };
    if (navigator.locks && typeof navigator.locks.request === 'function') {
      return navigator.locks.request(STORAGE_KEY, runWithFreshState);
    }
    return runWithFreshState();
  }
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY || event.key === null) {
      state = loadState();
      render();
    }
  });
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function showToast(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('visible'), 3500);
  }
  function render() {
    $('#inventory-body').innerHTML = state.products.map(product => `<tr><td><span class="product-name">${escapeHtml(product.name)}</span><small class="cell-sub">${escapeHtml(product.category)}</small></td><td>${money(product.price)}</td><td><span class="stock ${product.quantity === 0 ? 'stock-out' : product.quantity <= 5 ? 'stock-low' : ''}">${product.quantity}<small>${product.quantity === 1 ? ' unidad' : ' unidades'}</small></span></td></tr>`).join('');
    $('#inventory-count').textContent = `${state.products.length} repuestos`;
    const selected = $('#product').value;
    $('#product').innerHTML = '<option value="">Selecciona un repuesto…</option>' + state.products.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} · ${p.quantity} disp.</option>`).join('');
    if (state.products.some(p => p.id === selected)) $('#product').value = selected;
    $('#stat-products').textContent = state.products.length;
    $('#stat-units').textContent = state.products.reduce((total, item) => total + item.quantity, 0);
    $('#stat-requests').textContent = state.requests.length;
    $('#stat-pending').textContent = state.requests.filter(item => item.status === 'Pendiente').length;
    $('#request-count').textContent = `${state.requests.length} registros`;
    $('#requests-body').innerHTML = state.requests.map(request => `<tr><td><span class="product-name">${escapeHtml(request.customer)}</span><small class="cell-sub">${escapeHtml(request.phone)}</small></td><td>${escapeHtml(request.productName)}</td><td>${request.quantity}</td><td>${money(request.total)}</td><td class="date-cell">${dateText(request.createdAt)}</td><td><span class="status status-${request.status.toLowerCase()}">${request.status}</span></td><td>${request.status === 'Pendiente' ? `<div class="row-actions"><button type="button" data-action="Aprobada" data-id="${escapeHtml(request.id)}" class="approve-button">Aprobar</button><button type="button" data-action="Rechazada" data-id="${escapeHtml(request.id)}" class="reject-button">Rechazar</button></div>` : '<span class="done-mark">—</span>'}</td></tr>`).join('');
    $('#empty-requests').hidden = state.requests.length > 0;
    $('#log-count').textContent = `${state.logs.length} eventos`;
    $('#log-list').innerHTML = state.logs.map(item => `<article class="log-entry"><time>${dateText(item.at)}</time><span><strong>${escapeHtml(item.action)}</strong><small>${escapeHtml(item.detail)}</small></span></article>`).join('');
    $('#empty-log').hidden = state.logs.length > 0;
    updateAvailability();
  }
  function updateAvailability() {
    const product = state.products.find(item => item.id === $('#product').value);
    const box = $('#availability');
    if (!product) { box.textContent = 'Elige un repuesto para consultar existencias.'; box.className = 'availability'; return; }
    box.textContent = product.quantity === 0 ? 'Sin existencias disponibles.' : `${product.quantity} ${product.quantity === 1 ? 'unidad disponible' : 'unidades disponibles'} · ${money(product.price)} c/u`;
    box.className = `availability ${product.quantity === 0 ? 'availability-out' : ''}`;
  }
  $('#product').addEventListener('change', updateAvailability);
  $('#request-form').addEventListener('submit', async event => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const customer = String(form.get('customer') || '').trim();
    const phone = String(form.get('phone') || '').trim();
    try {
      await withStateLock(() => {
        const product = state.products.find(item => item.id === form.get('product'));
        const result = InventoryRules.createRequest({ products: state.products, productId: form.get('product'), quantity: form.get('quantity'), customer, phone, requests: state.requests });
        state.requests.unshift(result.request);
        if (result.accepted) log('Solicitud creada', `${result.request.id}: ${customer} solicitó ${result.request.quantity} × ${result.request.productName}. Se reservaron unidades.`);
        else log('Solicitud rechazada por inventario', `${result.request.id}: ${customer} solicitó ${result.request.quantity} × ${result.request.productName}; disponibles: ${product.quantity}.`);
        save(); render();
        const message = RequestFormUtils.requestFeedback(result, product);
        $('#form-message').textContent = message; $('#form-message').className = `form-message ${result.accepted ? 'message-success' : 'message-error'}`;
        showToast(result.accepted ? 'Solicitud creada y stock reservado.' : 'Solicitud rechazada por falta de existencias.');
        RequestFormUtils.resetRequestForm(formElement, $('#quantity'), render);
      });
    } catch (error) {
      $('#form-message').textContent = error.message; $('#form-message').className = 'form-message message-error';
    }
  });
  $('#requests-body').addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]'); if (!button) return;
    try {
      await withStateLock(() => {
        const request = state.requests.find(item => item.id === button.dataset.id); if (!request) { render(); return; }
        InventoryRules.changeStatus({ products: state.products, request, status: button.dataset.action });
        log(button.dataset.action === 'Aprobada' ? 'Solicitud aprobada' : 'Solicitud rechazada', `${request.id}: ${request.customer} · ${request.productName}${button.dataset.action === 'Rechazada' ? ` · ${request.quantity} unidades devueltas al inventario.` : ''}`);
        save(); render(); showToast(button.dataset.action === 'Aprobada' ? 'Solicitud aprobada.' : 'Solicitud rechazada; unidades devueltas al inventario.');
      });
    } catch (error) { showToast(error.message); }
  });
  $('#reset-button').addEventListener('click', async () => {
    if (!window.confirm('¿Restablecer inventario, solicitudes y registro a los datos ficticios iniciales?')) return;
    await withStateLock(() => {
      state = { products: starterProducts.map(item => ({ ...item })), requests: [], logs: [] };
      log('Datos restablecidos', 'Se cargó nuevamente el inventario ficticio de ejemplo.'); save(); render(); showToast('Datos de ejemplo restablecidos.');
    });
  });
  state = loadState();
  if (state.logs.length === 0 && state.requests.length === 0) log('Sesión iniciada', 'Se cargó el inventario ficticio de ejemplo.');
  save(); render();
})();


