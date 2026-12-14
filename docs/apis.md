# Documentación de APIs REST — Sistema Restaurante (Laravel 12)

Todas las rutas API están prefijadas con `/api` y devuelven respuestas en formato **JSON**.

- **URL base local**: `http://127.0.0.1:8000/api`
- **Zona horaria oficial**: `America/Lima` (Hora Peruana UTC-5)
- **Autenticación**: Tokens Bearer mediante **Laravel Sanctum**

## Cabeceras Estándar

```http
Accept: application/json
Content-Type: application/json
Authorization: Bearer <token_sanctum>
```
*(La cabecera `Authorization` es obligatoria en todas las rutas protegidas).*

---

## 1. Autenticación (`/api/auth`)

### `POST /api/auth/login`
Autentica a un empleado activo usando su **DNI** o **correo electrónico** y emite un token Sanctum.

- **Acceso**: Público
- **Body**:
  ```json
  {
    "identificador": "70000002",
    "password": "mozo123"
  }
  ```
- **Respuesta `200 OK`**:
  ```json
  {
    "token": "1|aBcDeFgHiJkLmNoPqRsTuVwXyZ...",
    "user": {
      "id": 2,
      "name": "Juan Pérez",
      "dni": "70000002",
      "email": "mozo@restaurante.com",
      "rol": "mozo",
      "codigo_qr": "QR-MOZO-70000002",
      "activo": true
    }
  }
  ```
- **Errores**:
  - `401 Unauthorized`: Credenciales incorrectas.
  - `403 Forbidden`: Empleado con `activo = false`.

---

### `GET /api/usuarios`
Lista los usuarios/empleados activos del restaurante (`id`, `name`, `dni`, `email`, `rol`, `codigo_qr`).

- **Acceso**: Protegido (`auth:sanctum`)
- **Respuesta `200 OK`**: Arreglo de usuarios activos.

---

### `GET /api/auth/me`
Devuelve el perfil del empleado autenticado actualmente.

- **Acceso**: Protegido (`auth:sanctum`)
- **Respuesta `200 OK`**: Objeto `user`.

---

### `POST /api/auth/logout`
Revoca el token Bearer actual.

- **Acceso**: Protegido (`auth:sanctum`)
- **Respuesta `200 OK`**:
  ```json
  {
    "message": "Sesión cerrada correctamente."
  }
  ```

---

## 2. Salón, Carta y Métricas

### `GET /api/bootstrap`
Carga en una sola petición el estado completo necesario para operar el salón y el POS.

- **Acceso**: Protegido (`auth:sanctum`)
- **Respuesta `200 OK`**:
  ```json
  {
    "mesas": [
      {
        "id": 1,
        "numero": "Mesa 1",
        "capacidad": 4,
        "estado": "ocupada",
        "comanda_activa": {
          "id": 2,
          "codigo": "CMD-0002",
          "estado": "en_preparacion",
          "total": "132.50",
          "mozo": { "id": 2, "name": "Lucía Paredes", "rol": "mozo" },
          "detalles": []
        }
      }
    ],
    "categorias": [
      {
        "id": 1,
        "nombre": "Entradas y Fríos",
        "area_preparacion": "cocina",
        "activo": true
      }
    ],
    "productos": [
      {
        "id": 1,
        "categoria_id": 1,
        "nombre": "Ceviche Clásico",
        "descripcion": "Pesca del día...",
        "precio": "36.00",
        "stock_actual": null,
        "disponible": true,
        "categoria": {
          "id": 1,
          "nombre": "Entradas y Fríos",
          "area_preparacion": "cocina"
        }
      }
    ],
    "mozos": [
      { "id": 2, "name": "Lucía Paredes", "dni": "72445566", "rol": "mozo" }
    ],
    "resumen": {
      "mesas_libres": 7,
      "mesas_ocupadas": 2,
      "mesas_reservadas": 1,
      "comandas_activas": 2,
      "pendientes_cocina": 2,
      "comandas_pagadas_hoy": 1,
      "ventas_hoy_total": 68.0
    }
  }
  ```

---

### `PATCH /api/mesas/{mesa}/estado`
Alterna manualmente una mesa sin comanda activa entre `libre` y `reservada`.

- **Acceso**: Protegido (`auth:sanctum`)
- **Body**:
  ```json
  {
    "estado": "reservada"
  }
  ```
- **Respuesta `200 OK`**: Objeto `Mesa` actualizado.
- **Error `422 Unprocessable Entity`**: Si la mesa tiene una comanda activa en curso.

---

## 3. Comandas (`/api/comandas`)

### `GET /api/comandas`
Lista comandas ordenando primero las activas y luego las más recientes. Soporta **modo paginado ligero** para evitar sobrecarga cuando existen miles de comandas históricas.

- **Acceso**: Protegido (`auth:sanctum`)
- **Query Params opcionales**:
  - `paginado=1`: Activa respuesta paginada ligera (cabeceras + `detalles_count` + `resumen_dia`).
  - `fecha`: Filtra por día exacto de creación en Hora Peruana (`YYYY-MM-DD`, ej. `2026-12-13`).
  - `tipo_comprobante`: `precuenta` | `boleta` | `factura`.
  - `page`: Número de página (por defecto `1`).
  - `per_page`: Registros por página (`5` a `50`, por defecto `15`).
  - `q`: Búsqueda por código (`CMD-0003`), comprobante (`B001-000001`), cliente/RUC, mesa o mozo.
  - `solo_activas=1`: Excluye comandas `pagada` y `anulada`.
  - `estado`: `abierta` | `en_preparacion` | `lista` | `entregada` | `pagada` | `anulada`.
  - `tipo`: `salon` | `llevar` | `delivery`.
  - `mesa_id`: ID numérico de mesa.
- **Respuesta `200 OK` (con `paginado=1`)**:
  ```json
  {
    "data": [
      {
        "id": 2,
        "codigo": "CMD-0002",
        "tipo": "salon",
        "estado": "en_preparacion",
        "total": "132.50",
        "detalles_count": 4,
        "mesa": { "id": 1, "numero": "Mesa 1" },
        "mozo": { "id": 2, "name": "Lucía Paredes", "rol": "mozo" }
      }
    ],
    "meta": {
      "current_page": 1,
      "last_page": 1,
      "per_page": 15,
      "total": 3,
      "has_more": false
    }
  }
  ```

---

### `GET /api/comandas/{comanda}`
Obtiene el detalle completo de una comanda específica.

- **Acceso**: Protegido (`auth:sanctum`)
- **Respuesta `200 OK`**: Objeto `Comanda` con relaciones cargadas.

---

### `POST /api/comandas`
Crea una nueva comanda de forma transaccional.

- **Reglas de negocio automáticas**:
  1. Genera código correlativo único (`CMD-0001`, `CMD-0002`, ...).
  2. Si `tipo = "salon"`, verifica que la mesa no tenga otra comanda activa y pasa la mesa a `ocupada`.
  3. Congela `precio_unitario` tomando el precio vigente de `productos.precio`.
  4. Si el producto tiene `stock_actual !== null`, valida disponibilidad y descuenta las unidades pedidas.
  5. Si algún ítem pertenece a `cocina` o `bar`, la comanda inicia en `en_preparacion` (y sus ítems en `pendiente`); los ítems con `area_preparacion = "ninguna"` inician directamente en `listo`.

- **Body**:
  ```json
  {
    "tipo": "salon",
    "mesa_id": 4,
    "mozo_id": 2,
    "descuento": 5.00,
    "observaciones": "Cliente frecuente",
    "enviar_cocina": true,
    "detalles": [
      {
        "producto_id": 4,
        "cantidad": 1,
        "nota_cocina": "Término medio, sin cebolla"
      },
      {
        "producto_id": 11,
        "cantidad": 2,
        "nota_cocina": "Helada"
      }
    ]
  }
  ```
- **Respuesta `201 Created`**: Objeto `Comanda` creado con totales calculados.
- **Errores `422`**: Mesa ya ocupada, producto no disponible o stock insuficiente.

---

### `POST /api/comandas/{comanda}/detalles`
Agrega una nueva ronda de platos o bebidas a una comanda activa (no `pagada` ni `anulada`).

- **Reglas de negocio**:
  - Marca automáticamente cada nuevo ítem con `es_adicional = true` y un número correlativo de `ronda` (`2`, `3`, ...) para separarlo visualmente de los platos del pedido inicial (`es_adicional = false`, `ronda = 1`).
  - Congela `precio_unitario`, descuenta `stock_actual` si corresponde y recalcula `subtotal` y `total`.
  - Si la comanda ya estaba en `lista` o `entregada` y los nuevos ítems requieren cocina/bar, regresa automáticamente el estado de la comanda a `en_preparacion` (volviendo a bloquear el cobro hasta que los nuevos platos también se entreguen).
- **Body**:
  ```json
  {
    "detalles": [
      {
        "producto_id": 9,
        "cantidad": 2,
        "nota_cocina": "Con poco hielo"
      }
    ]
  }
  ```
- **Respuesta `200 OK`**: Objeto `Comanda` actualizado.

---

### `PATCH /api/comandas/{comanda}`
Actualiza descuento, observaciones generales o mozo asignado de una comanda abierta y recalcula el `total`.

- **Body**:
  ```json
  {
    "descuento": 10.00,
    "observaciones": "Descuento autorizado por gerencia",
    "mozo_id": 2
  }
  ```
- **Respuesta `200 OK`**: Objeto `Comanda` recalculado.

---

### `PATCH /api/comandas/{comanda}/estado`
Cambia el estado general de la comanda completa (sin necesidad de confirmar plato por plato) y permite definir el comprobante al momento del cobro.

- **Body (ejemplo entrega completa)**:
  ```json
  {
    "estado": "entregada"
  }
  ```
- **Body (ejemplo cobro convirtiendo Pre-cuenta en Factura)**:
  ```json
  {
    "estado": "pagada",
    "tipo_comprobante": "factura",
    "cliente_documento": "20601234567",
    "cliente_nombre": "Inversiones Gastronómicas SAC"
  }
  ```
- **Valores permitidos en `estado`**: `en_preparacion` (*En cocina*), `entregada` (*Entregado*), `pagada` (*Pagado*), `anulada`.
- **Regla de Pre-cuenta vs. Comprobante**:
  - Mientras `estado` sea `en_preparacion` o `entregada`, la comanda se mantiene siempre como **Pre-cuenta** (`tipo_comprobante = "precuenta"`).
  - Al pasar a `estado = "pagada"`, se convierte obligatoriamente en **Boleta** (`B001-XXXXXX`) o **Factura** (`F001-XXXXXX`).
- **Restricciones obligatorias para `estado = "pagada"`**:
  1. La comanda **debe estar previamente en `estado = "entregada"`** (`422` si sigue en `en_preparacion`).
  2. `tipo_comprobante` **debe ser `"boleta"` o `"factura"`** (`422` si es `"precuenta"`).
  3. Si `tipo_comprobante = "factura"`, es obligatorio enviar `cliente_documento` (RUC).
- **Efectos automáticos**:
  - `entregada`: Marca todos los ítems activos como `entregado`, conserva `precuenta` y habilita el pago.
  - `pagada`: Convierte la pre-cuenta en `boleta` o `factura`, registra `cerrada_at` y libera la mesa (`libre`).
  - `anulada`: Repone `stock_actual` directo, registra `cerrada_at` y libera la mesa.

---

### `PATCH /api/comandas/{comanda}/comprobante`
Permite convertir posteriormente una comanda que quedó como **Pre-cuenta** (incluso si ya fue cobrada como `pagada`) en **Boleta** o **Factura**.

- **Body**:
  ```json
  {
    "tipo_comprobante": "boleta",
    "cliente_documento": "72445566",
    "cliente_nombre": "Juan Pérez"
  }
  ```
- **Respuesta `200 OK`**: Objeto `Comanda` con `numero_comprobante` correlativo generado (`B001-XXXXXX` o `F001-XXXXXX`).

---

## 4. Cocina y Bar — KDS

### `GET /api/cocina/cola`
Devuelve las comandas activas (`abierta`, `en_preparacion`, `lista`) ordenadas por llegada (`created_at ASC`), filtrando únicamente los ítems que requieren preparación según la estación solicitada.

- **Acceso**: Protegido (`auth:sanctum`)
- **Query Params**:
  - `area`:
    - `todas` *(por defecto)*: Incluye ítems de `cocina` y `bar` (omite `ninguna`).
    - `cocina`: Solo ítems cuya categoría tiene `area_preparacion = "cocina"`.
    - `bar`: Solo ítems cuya categoría tiene `area_preparacion = "bar"`.
- **Respuesta `200 OK`**: Arreglo de comandas activas con sus `detalles` filtrados.

---

### `PATCH /api/comanda-detalles/{detalle}/estado`
Actualiza el estado de preparación individual (`estado_cocina`) de una línea del pedido.

- **Body**:
  ```json
  {
    "estado_cocina": "listo"
  }
  ```
- **Valores permitidos**: `pendiente`, `preparando`, `listo`, `entregado`, `cancelado`.
- **Respuesta `200 OK`**: Objeto `Comanda` padre actualizado con todos sus detalles.

---

## 5. Administración de Mesas y Carta (`/api/admin`)

> **Permisos estrictos**: Todos los endpoints bajo `/api/admin/*` requieren autenticación (`auth:sanctum`) **y** `user.rol === 'admin'`. Si un `mozo`, `cajero` o `cocina` los invoca, devuelven **`403 Forbidden`**.

### `POST /api/admin/mesas`
Agrega una nueva mesa al salón en estado `libre`.
- **Body**:
  ```json
  {
    "numero": "Mesa 7",
    "capacidad": 4
  }
  ```
- **Respuesta `201 Created`**: Objeto `Mesa`.

### `PATCH /api/admin/mesas/{mesa}`
Actualiza nombre/número o capacidad de una mesa.

### `DELETE /api/admin/mesas/{mesa}`
Elimina una mesa si no tiene una comanda activa (`422` si está ocupada).

---

### `POST /api/admin/categorias`
Crea una nueva categoría de carta.
- **Body**:
  ```json
  {
    "nombre": "Postres Caseros",
    "area_preparacion": "cocina"
  }
  ```

---

### `POST /api/admin/productos`
Agrega un nuevo plato o bebida a la carta con **sugerencias personalizadas opcionales** (pueden enviarse como arreglo de textos o dejarse en `null` / `[]`).

- **Body**:
  ```json
  {
    "categoria_id": 2,
    "nombre": "Tallarín Saltado Criollo",
    "descripcion": "Salteado al wok con lomo fino y verduras.",
    "precio": 38.00,
    "stock_actual": null,
    "disponible": true,
    "sugerencias": ["Término medio", "Sin cebolla", "Bien jugoso"]
  }
  ```
- **Respuesta `201 Created`**: Objeto `Producto` con relación `categoria`.

### `PATCH /api/admin/productos/{producto}`
Edita cualquier campo del plato, incluyendo agregar, modificar o vaciar (`"sugerencias": null`) sus sugerencias personalizadas, o pausar/activar `disponible`.

### `DELETE /api/admin/productos/{producto}`
Retira el plato mediante `SoftDeletes` sin afectar comandas históricas.
