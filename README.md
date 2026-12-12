# Ruta Motor · aplicación local de práctica

Aplicación estática para practicar la gestión de solicitudes de cotización de repuestos para motos. No requiere instalación, cuenta ni conexión de red. Los datos se guardan en el almacenamiento local del navegador del equipo.

## Abrir en Windows

1. Abre la carpeta `C:\Users\57310\Documents\ProyectoRepuestosDemo` en el Explorador.
2. Haz doble clic en `index.html` (o clic derecho → Abrir con → Edge/Chrome).
3. Para borrar el estado de práctica y volver a los ejemplos, usa **Restablecer datos de ejemplo** dentro de la página.

Los productos iniciales son ficticios. Una solicitud con unidades suficientes queda **Pendiente** y reserva las unidades inmediatamente. Una solicitud que excede el inventario se guarda como **Rechazada** y no cambia el stock. Si una solicitud pendiente se rechaza desde la tabla, las unidades reservadas regresan al inventario; aprobarla mantiene la reserva.

## Pruebas automatizadas

Requiere Node.js instalado. Desde PowerShell, dentro de esta carpeta, ejecuta:

```powershell
node --test .\tests\inventory.test.js
```

Las pruebas cubren reserva de stock, cero existencias, cantidad excesiva, entradas inválidas, devolución de reservas, estados e inventario negativo.

## Datos y privacidad

Esta demo no tiene servidor. `localStorage` conserva información únicamente en el navegador utilizado. El formulario es para datos ficticios; no introduzcas información personal real. Las fuentes tipográficas se sirven localmente mediante las fuentes de reserva del sistema.

Práctica de ramas: primer cambio en una rama independiente.
