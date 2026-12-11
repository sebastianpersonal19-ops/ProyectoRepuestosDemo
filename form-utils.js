(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RequestFormUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function resetRequestForm(formElement, quantityInput, render) {
    formElement.reset();
    quantityInput.value = '1';
    render();
  }
  function requestFeedback(result, product) {
    return result.accepted
      ? `Solicitud ${result.request.id} creada. Stock reservado: ${product.quantity} unidades restantes.`
      : `Solicitud rechazada: ${result.reason}`;
  }
  return { resetRequestForm, requestFeedback };
});
