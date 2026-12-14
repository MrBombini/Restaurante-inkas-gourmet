# Documentación del Frontend — Control de Comandas

Aplicación SPA construida en **React 19**, **Vite 8** y **Tailwind CSS v4** (`@tailwindcss/vite`) con un sistema visual minimalista, moderno y monocromático (`zinc`) enfocado en velocidad operativa para salón, cocina, bar y caja.

---

## 1. Estructura de Archivos

```text
Frontend/
├── .env                            # Variable VITE_API_URL (ej. http://localhost:8000/api)
├── .env.example                    # Plantilla de variables de entorno
├── index.html                      # Punto de entrada HTML
├── vite.config.js                  # Configuración de Vite y proxy local
└── src/
    ├── main.jsx                    # Montaje raíz de React
    ├── index.css                   # @import "tailwindcss" + tipografía base y scrollbar sutil
    ├── App.jsx                     # BrowserRouter, guardias de sesión y renderizado del mapa de rutas
    ├── context/
    │   ├── restaurantContextObject.js # Instancia createContext separada para Fast Refresh
    │   └── RestaurantContext.jsx   # Estado global ligero (sesión + /bootstrap vía useFetch)
    ├── layouts/
    │   └── MainLayout.jsx          # Sidebar arquitectónico, cabecera glass y <Suspense><Outlet /></Suspense>
    ├── routes/
    │   └── routesMap.js            # Mapa declarativo de rutas con React.lazy() por módulo
    ├── hooks/
    │   ├── useFetch.js             # Hook centralizado (GET reactivos, refetch y execute)
    │   └── useRestaurant.js        # Acceso tipado al RestaurantContext
    ├── services/
    │   └── api.js                  # Instancia Axios con VITE_API_URL e interceptores Sanctum
    ├── utils/
    │   ├── peruDateTime.js         # Utilidades de fecha y hora en zona America/Lima (UTC-5)
    │   └── printComanda.js         # Impresión térmica 80 mm en iframe oculto (Cuenta y Ticket Cocina)
    └── components/
        ├── Icons.jsx               # Iconos SVG vectoriales monocromáticos (trazo 1.75px)
        ├── LoginView.jsx           # Ruta /login (lazy) autenticación limpia por DNI o correo
        ├── SalonView.jsx           # Ruta /salon (lazy) con métricas Bento y mapa de mesas
        ├── PedidoPosView.jsx       # Ruta /nuevo-pedido (lazy) con catálogo y ticket lateral
        ├── ComandasView.jsx        # Ruta /comandas (lazy + paginación incremental con IntersectionObserver)
        ├── ComandaDetallePanel.jsx # Subpanel lazy estilo recibo que consulta GET /comandas/{id}
        ├── CocinaBarView.jsx       # Ruta /cocina (lazy + resumen en vivo de comandas y platos en cocina)
        └── AdminCatalogoView.jsx   # Ruta /administracion (lazy, exclusiva rol admin: mesas, platos y sugerencias)
```

---

## 2. Sistema Visual Minimalista con Tailwind CSS v4

- **Paleta monocromática refinada (`zinc`)**: Capas sutiles (`bg-zinc-50/80` sobre tarjetas `bg-white` con bordes `border-zinc-200/80` y acentos primarios en `bg-zinc-900` / `zinc-950`), evitando saturación de colores pero manteniendo profundidad visual mediante micro-sombras, controles segmentados (`bg-zinc-100/80 p-1 rounded-xl`) y cabecera con efecto cristal (`backdrop-blur-md`).
- **Iconografía propia y tipografía tabular**: Iconos vectoriales ligeros en `Icons.jsx` y `tabular-nums` / `font-mono` en códigos `CMD-XXXX`, precios, barras de progreso y cronómetros KDS.
- **Micro-indicadores de estado**: Puntos de `6px` (`size-1.5 rounded-full`) en esmeralda, ámbar, neutro o rosa únicamente para comunicar estado operativo sin teñir toda la interfaz.

---

## 3. Capa de Datos: Variables de Entorno, Axios y `useFetch`

1. **Variable de entorno (`.env`)**:
   - `VITE_API_URL=http://localhost:8000/api` define el endpoint base consumido por `import.meta.env.VITE_API_URL` en `src/services/api.js`.
2. **Instancia Axios e interceptores (`src/services/api.js`)**:
   - Configura `withCredentials: true` (soportado por `supports_credentials = true` en `Backend/config/cors.php`).
   - **Interceptor de petición**: Adjunta automáticamente `Authorization: Bearer <token>` leyendo `auth_token` desde `localStorage`.
   - **Interceptor de respuesta**: Si detecta HTTP `401` fuera de `/auth/login`, limpia `auth_token` y emite el evento `auth:unauthorized` para cerrar la sesión de forma limpia en `App.jsx`.
3. **Fetching centralizado con `useFetch` (`src/hooks/useFetch.js`)**:
   - **Consultas automáticas (`GET`)**: `RestaurantContext` (`/bootstrap`), `ComandasView` (`/comandas?paginado=1...`), `ComandaDetallePanel` (`/comandas/{id}`) y `CocinaBarView` (`/cocina/cola?area=cocina`) se sincronizan reactivamente al montarse, al cambiar la URL o al invocar `refetch()`.
   - **Mutaciones bajo demanda (`POST` / `PATCH` / `DELETE`)**: Login, logout, apertura de comandas, adición de rondas, cambios de estado y gestión de carta/mesas se ejecutan mediante `execute({ url, method, body })` exponiendo `loading` y mensajes de validación `422` en `error`.
4. **Redirección automática por rol**:
   - Usuarios con rol `cocina` aterrizan directamente en **Cocina y bar** (`CocinaBarView`).
   - Usuarios con rol `admin`, `mozo` o `cajero` aterrizan en **Salón** (`SalonView`).

---

## 4. Funcionalidad por Vista

### 4.1 Salón (`SalonView.jsx`)
- **Barra compacta de métricas**: Muestra en una sola franja horizontal:
  - Mesas libres
  - Mesas ocupadas
  - Comandas activas
  - Platos pendientes/preparándose en cocina y bar
  - Total cobrado en el día (`S/`)
- **Tarjetas de mesa**:
  - **Mesa libre o reservada**: Permite **Abrir** una comanda (precarga la mesa en el POS) o alternar entre estado `libre` y `reservada`.
  - **Mesa ocupada**: Muestra código de comanda activa (`CMD-XXXX`), estado actual, total acumulado, nombre del mozo y progreso de platos listos (`listos / total`). Ofrece acceso directo a **Cuenta** (cobro/detalle) o **+ Ítem** (agregar nueva ronda a esa misma comanda).
- **Pedidos externos**: Botones rápidos **+ Para llevar** y **+ Delivery** que abren el POS sin requerir mesa.

### 4.2 Toma de Pedido / POS (`PedidoPosView.jsx`)
Opera en dos modos reutilizando el mismo catálogo:
1. **Modo Nueva Comanda**:
   - Selección de canal (`Salón`, `Llevar`, `Delivery`), mesa libre y mozo responsable.
   - Filtro por categoría y búsqueda instantánea por nombre o descripción.
   - Clic directo sobre cualquier tarjeta de producto para sumarlo al pedido (bloquea automáticamente productos agotados cuando `stock_actual === 0`).
   - Control de cantidades (`−` / `+`) respetando el tope de `stock_actual` si el producto tiene control de stock directo.
   - Campo individual de `nota_cocina` por línea (ej. *"sin cebolla"*, *"término medio"*).
   - Descuento opcional en soles y observación general antes de confirmar.
2. **Modo Adicional / Nueva Ronda (`comandaDestino`)**:
   - Se activa al pulsar **+ Ítem** desde una mesa ocupada o desde el detalle de una comanda abierta.
   - Envía únicamente los nuevos productos a `POST /api/comandas/{id}/detalles`, recalculando totales y reactivando el aviso en cocina si corresponde.

### 4.3 Comandas, Pre-cuentas y Filtro Diario (`ComandasView.jsx` + `ComandaDetallePanel.jsx`)
1. **Ciclo de 3 Estados (`En cocina` → `Entregado` → `Pagado`) y Comprobantes**:
   - **En cocina (`en_preparacion`)**: Estado inicial al abrir la comanda o al agregarle nuevos platos. Se considera **Pre-cuenta** y mantiene bloqueado el pago.
   - **Entregado (`entregada`)**: El pedido ya fue servido en mesa. Sigue siendo una **Pre-cuenta**, pero habilita el selector para pagar.
   - **Pagado (`pagada`)**: Al registrar el pago eligiendo **Boleta** (`B001-XXXXXX`) o **Factura** (`F001-XXXXXX`), la pre-cuenta se convierte en el comprobante elegido y libera la mesa.
   - **Impresión térmica de 80 mm (`printComanda.js`)**: Permite imprimir la **Pre-cuenta** mientras está en cocina o entregada, la **Boleta / Factura** cuando ya está pagada, o el **Ticket cocina** interno.
2. **Separación Visual de Platos Iniciales vs. Agregados Después**:
   - Tanto en `ComandaDetallePanel.jsx` como en `CocinaBarView.jsx` (KDS), los ítems creados al abrir la comanda (`es_adicional = false`, `ronda = 1`) se muestran arriba bajo **Pedido inicial**, separados por una línea divisoria punteada con etiqueta **Agregados después** respecto a las rondas adicionales (`es_adicional = true`, `ronda >= 2`, mostrando número de ronda y hora peruana en que se agregaron).
3. **Filtro por Día y Hora Peruana (`America/Lima`)**:
   - La cabecera superior y el panel de Comandas muestran el día activo y la hora en **Hora Peruana (`UTC-5`)**.
   - Por defecto filtra las comandas del día actual en Perú (`fecha = YYYY-MM-DD`), permitiendo navegar con flechas día anterior/siguiente, selector de calendario, botón **Ir a Hoy** o **Todas las fechas**, mostrando el resumen contable diario.
4. **Entrega Completa en 1 Clic (Sin confirmar plato por plato)**:
   - Cada línea muestra cantidad, nombre, **precio por unidad congelado (`S/ c/u`)**, **importe total de línea**, notas de cocina y el bloque de **Observaciones generales**.
   - Un único botón **Marcar pedido entregado completo** confirma toda la comanda de una sola vez y desbloquea el selector de Boleta/Factura para cobrar.
5. **Estrategia Lazy Anti-Sobrecarga**:
   - Tanto `ComandasView` como `ComandaDetallePanel` usan `React.lazy`, paginación en bloques de 15 cabeceras con `IntersectionObserver` y consulta de detalle bajo demanda (`GET /comandas/{id}`).

### 4.4 Pantalla de Cocina (`CocinaBarView.jsx`)
- Muestra de forma limpia las comandas activas en estado **En cocina** (`/cocina/cola?area=cocina`), sin bloques de resumen adicionales.
- Cada ticket incluye mesa/canal, código, fecha y hora, minutos transcurridos, observaciones, separación entre pedido inicial y platos agregados después, botón de impresión de ticket y un único botón **Marcar entregado**.

### 4.5 Administración de Carta y Mesas (`AdminCatalogoView.jsx`)
- **Acceso exclusivo para `rol === 'admin'`**:
  - La sección **Administración → Carta y mesas** (`/administracion`) no aparece en el menú para `mozo`, `cocina` ni `cajero`.
  - Si un usuario sin rol `admin` intenta ingresar manualmente a `/administracion`, el guardia `<RequireRole>` lo redirige automáticamente, y el backend responde `403 Forbidden`.
- **Gestión de Platos y Sugerencias Personalizadas**:
  - Permite crear, editar, pausar/activar o retirar platos (con `SoftDeletes` para no afectar comandas pasadas) y crear nuevas categorías.
  - Cada plato permite configurar una lista opcional de **sugerencias personalizadas** (ej. `["Término medio", "Sin cebolla"]`) o **dejarlas completamente vacías (`null`)**. En el POS (`PedidoPosView.jsx`), cada plato muestra únicamente sus propias sugerencias configuradas (o ninguna si se dejó vacío).
- **Gestión de Mesas**:
  - Permite agregar nuevas mesas con su capacidad, editarlas o eliminarlas (bloqueando eliminación si tienen una comanda activa).

---

## 5. Comandos de Desarrollo

```powershell
# Instalar dependencias
cd d:\vsc\sistema-restaurante\Frontend
pnpm install

# Servidor de desarrollo (http://localhost:5173)
pnpm run dev

# Revisión estática con oxlint
pnpm run lint

# Compilación de producción
pnpm run build
```
