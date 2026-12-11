const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createRequest, changeStatus, assertInventory } = require('../inventory.js');
const { resetRequestForm, requestFeedback } = require('../form-utils.js');
const fixture = quantity => [{ id: 'p1', name: 'Repuesto de prueba', price: 1000, quantity }];
const requestData = (products, quantity) => createRequest({ products, productId: 'p1', quantity, customer: 'Cliente ficticio', phone: '3000000000', now: new Date('2026-01-01T12:00:00Z') });
test('permite solicitar 3 de 10 y reserva dejando 7', () => { const products = fixture(10); const result = requestData(products, 3); assert.equal(result.accepted, true); assert.equal(result.request.status, 'Pendiente'); assert.equal(products[0].quantity, 7); assert.equal(assertInventory(products), true); });
test('rechaza una solicitud mayor al inventario sin reducir existencias', () => { const products = fixture(5); const result = requestData(products, 6); assert.equal(result.accepted, false); assert.equal(result.request.status, 'Rechazada'); assert.equal(products[0].quantity, 5); assert.match(result.reason, /Stock insuficiente/); });
test('rechaza cuando no hay unidades y conserva inventario en cero', () => { const products = fixture(0); const result = requestData(products, 1); assert.equal(result.accepted, false); assert.equal(products[0].quantity, 0); });
test('rechaza cantidades cero, negativas y fraccionarias', () => { for (const quantity of [0, -1, 1.5]) assert.throws(() => requestData(fixture(10), quantity), /entero mayor que cero/); });
test('rechazar una pendiente devuelve la reserva una sola vez', () => { const products = fixture(10); const result = requestData(products, 3); changeStatus({ products, request: result.request, status: 'Rechazada' }); assert.equal(products[0].quantity, 10); assert.equal(result.request.status, 'Rechazada'); assert.throws(() => changeStatus({ products, request: result.request, status: 'Aprobada' }), /Solo puedes cambiar/); assert.equal(products[0].quantity, 10); });
test('no permite inventario negativo ni estados desconocidos', () => { assert.throws(() => assertInventory(fixture(-1)), /Inventario inválido/); const products = fixture(3); const result = requestData(products, 1); assert.throws(() => changeStatus({ products, request: result.request, status: 'Enviado' }), /Estado no válido/); });
test('valida los datos requeridos del cliente', () => { assert.throws(() => createRequest({ products: fixture(2), productId: 'p1', quantity: 1, customer: ' ', phone: '123' }), /nombre y el teléfono/); });

test('acepta teléfonos ficticios de 10 dígitos y con indicativo +57', () => {
  for (const phone of ['3000000000', '+57 300 000 0000', '573000000000']) {
    const result = createRequest({ products: fixture(2), productId: 'p1', quantity: 1, customer: 'Cliente ficticio', phone });
    assert.equal(result.request.phone, phone);
  }
});
test('rechaza letras y longitudes telefónicas inválidas al crear la solicitud', () => {
  for (const phone of ['300ABC0000', '12345', '12345678901']) {
    assert.throws(() => createRequest({ products: fixture(2), productId: 'p1', quantity: 1, customer: 'Cliente ficticio', phone }), /teléfono debe tener/);
  }
});

test('limpia el formulario usando la referencia capturada antes de esperar el bloqueo', async () => {
  let currentTarget = { resetCalls: 0, reset() { this.resetCalls += 1; } };
  const formElement = currentTarget;
  const quantityInput = { value: '6' };
  let renderCalls = 0;
  await Promise.resolve();
  currentTarget = null;
  resetRequestForm(formElement, quantityInput, () => { renderCalls += 1; });
  assert.equal(formElement.resetCalls, 1);
  assert.equal(quantityInput.value, '1');
  assert.equal(renderCalls, 1);
  assert.equal(currentTarget, null);
});
test('muestra un aviso claro cuando el stock no alcanza', () => {
  const result = { accepted: false, reason: 'Stock insuficiente: quedan 2 unidades.' };
  assert.equal(requestFeedback(result, { quantity: 2 }), 'Solicitud rechazada: Stock insuficiente: quedan 2 unidades.');
});
test('informa la reserva restante al registrar una solicitud válida', () => {
  const result = { accepted: true, request: { id: 'REQ-1' } };
  assert.equal(requestFeedback(result, { quantity: 7 }), 'Solicitud REQ-1 creada. Stock reservado: 7 unidades restantes.');
});

test('usa rojo claro para errores y verde para solicitudes correctas', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /\.message-error\{[^}]*color:#a83e36;[^}]*background:#fff0ee;/);
  assert.match(css, /\.message-success\{[^}]*color:var\(--green\);[^}]*background:#e6f3ec;/);
});
