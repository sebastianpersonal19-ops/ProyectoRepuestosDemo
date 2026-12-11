(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.InventoryRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VALID_STATUSES = ['Pendiente', 'Aprobada', 'Rechazada'];
  function createRequest({ products, productId, quantity, customer, phone, requests = [], now = new Date() }) {
    const product = products.find(item => item.id === productId);
    const amount = Number(quantity);
    if (!product) throw new Error('Selecciona un repuesto válido.');
    if (!Number.isSafeInteger(amount) || amount < 1) throw new Error('La cantidad debe ser un número entero mayor que cero.');
    const cleanCustomer = String(customer || '').trim();
    const cleanPhone = String(phone || '').trim();
    if (!cleanCustomer || !cleanPhone) throw new Error('Completa el nombre y el teléfono del cliente.');
    const phoneForValidation = cleanPhone.replace(/[\s()-]/g, '');
    if (!/^(?:\d{10}|\+?57\d{10})$/.test(phoneForValidation)) throw new Error('El teléfono debe tener 10 dígitos o incluir el indicativo +57.');
    const enough = product.quantity >= amount;
    const request = {
      id: `REQ-${now.getTime()}-${requests.length + 1}`,
      customer: cleanCustomer,
      phone: cleanPhone,
      productId: product.id,
      productName: product.name,
      quantity: amount,
      unitPrice: product.price,
      total: product.price * amount,
      status: enough ? 'Pendiente' : 'Rechazada',
      createdAt: now.toISOString(),
      stockReserved: enough
    };
    if (enough) product.quantity -= amount;
    return { request, accepted: enough, reason: enough ? null : `Stock insuficiente: quedan ${product.quantity} unidades.` };
  }
  function changeStatus({ products, request, status }) {
    if (!VALID_STATUSES.includes(status)) throw new Error('Estado no válido.');
    if (request.status !== 'Pendiente') throw new Error('Solo puedes cambiar solicitudes pendientes.');
    if (status === 'Rechazada' && request.stockReserved) {
      const product = products.find(item => item.id === request.productId);
      if (product) product.quantity += request.quantity;
      request.stockReserved = false;
    }
    request.status = status;
    return request;
  }
  function assertInventory(products) {
    for (const product of products) {
      if (!Number.isSafeInteger(product.quantity) || product.quantity < 0) throw new Error(`Inventario inválido para ${product.name}.`);
    }
    return true;
  }
  return { VALID_STATUSES, createRequest, changeStatus, assertInventory };
});
