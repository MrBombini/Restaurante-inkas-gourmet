import {
  formatearFechaCortaPeru,
  formatearHoraPeru,
} from './peruDateTime'

function escapeHtml(str) {
  if (str === null || str === undefined) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderItemCuenta(det) {
  const nombre = escapeHtml(det.producto?.nombre || 'Producto')
  const unit = Number(det.precio_unitario || 0).toFixed(2)
  const sub = Number(det.subtotal || 0).toFixed(2)
  const nota = det.nota_cocina
    ? `<div class="note">↳ ${escapeHtml(det.nota_cocina)}</div>`
    : ''

  return `
    <div class="item">
      <div class="item-main">
        <span><strong>${det.cantidad}x</strong> ${nombre}</span>
        <span class="num">S/ ${sub}</span>
      </div>
      <div class="item-sub">P. unit.: S/ ${unit} c/u</div>
      ${nota}
    </div>
  `
}

function renderItemCocina(det) {
  const nombre = escapeHtml(det.producto?.nombre || 'Producto')
  const nota = det.nota_cocina
    ? `<div class="note-kds">↳ NOTA: ${escapeHtml(det.nota_cocina)}</div>`
    : ''

  return `
    <div class="item-kds">
      <div class="item-kds-title"><strong>${det.cantidad}x</strong> ${nombre}</div>
      ${nota}
    </div>
  `
}

/**
 * Imprime la comanda en formato ticket térmico de 80 mm usando un iframe oculto
 * (no abre pestañas emergentes ni es bloqueado por el navegador).
 *
 * @param {object} comanda - Objeto Comanda con mesa, mozo y detalles.
 * @param {'cuenta'|'cocina'} modo - 'cuenta' (Pre-cuenta / Boleta / Factura) o 'cocina' (Comanda interna sin precios).
 */
export function imprimirComanda(comanda, modo = 'cuenta') {
  if (!comanda) return

  const esCocina = modo === 'cocina'
  const tipoDoc = comanda.tipo_comprobante || 'precuenta'

  let tituloDocumento = 'PRE-CUENTA'
  let subtituloDocumento = 'Documento no válido como comprobante de pago'

  if (esCocina) {
    tituloDocumento = 'COMANDA DE COCINA'
    subtituloDocumento = `Orden interna · ${escapeHtml(comanda.codigo)}`
  } else if (comanda.estado === 'pagada' && tipoDoc === 'boleta') {
    tituloDocumento = 'BOLETA DE VENTA'
    subtituloDocumento = escapeHtml(comanda.numero_comprobante || '')
  } else if (comanda.estado === 'pagada' && tipoDoc === 'factura') {
    tituloDocumento = 'FACTURA ELECTRÓNICA'
    subtituloDocumento = escapeHtml(comanda.numero_comprobante || '')
  }

  const ubicacion =
    comanda.tipo === 'salon'
      ? comanda.mesa?.numero || 'Salón'
      : comanda.tipo === 'llevar'
        ? 'Para llevar'
        : 'Delivery'

  const fechaTexto = formatearFechaCortaPeru(comanda.fecha, comanda.created_at)
  const horaTexto = formatearHoraPeru(comanda.hora, comanda.created_at)

  const detallesActivos = (comanda.detalles || []).filter(
    (d) => d.estado_cocina !== 'cancelado'
  )
  const iniciales = detallesActivos.filter(
    (d) => !d.es_adicional && (d.ronda || 1) === 1
  )
  const adicionales = detallesActivos.filter(
    (d) => Boolean(d.es_adicional) || (d.ronda || 1) > 1
  )

  const renderFn = esCocina ? renderItemCocina : renderItemCuenta

  const htmlIniciales = iniciales.map(renderFn).join('')
  const htmlAdicionales =
    adicionales.length > 0
      ? `
        <div class="round-sep"><span>AGREGADOS DESPUÉS (${adicionales.length})</span></div>
        ${adicionales.map(renderFn).join('')}
      `
      : ''

  const bloqueCliente =
    !esCocina && (comanda.cliente_documento || comanda.cliente_nombre)
      ? `
        <div class="meta-box">
          <div><strong>Cliente:</strong> ${escapeHtml(comanda.cliente_nombre || '—')}</div>
          ${
            comanda.cliente_documento
              ? `<div><strong>${tipoDoc === 'factura' ? 'RUC' : 'DNI'}:</strong> ${escapeHtml(comanda.cliente_documento)}</div>`
              : ''
          }
        </div>
      `
      : ''

  const bloqueObservaciones = comanda.observaciones
    ? `
      <div class="obs-box">
        <strong>Observaciones:</strong> ${escapeHtml(comanda.observaciones)}
      </div>
    `
    : ''

  const bloqueTotales = !esCocina
    ? `
      <div class="totals">
        <div class="row">
          <span>Subtotal</span>
          <span class="num">S/ ${Number(comanda.subtotal || 0).toFixed(2)}</span>
        </div>
        ${
          Number(comanda.descuento || 0) > 0
            ? `
              <div class="row">
                <span>Descuento</span>
                <span class="num">- S/ ${Number(comanda.descuento).toFixed(2)}</span>
              </div>
            `
            : ''
        }
        <div class="row total-final">
          <span>TOTAL</span>
          <span class="num">S/ ${Number(comanda.total || 0).toFixed(2)}</span>
        </div>
      </div>
      ${
        comanda.estado !== 'pagada'
          ? `
            <div class="precuenta-fill">
              <div class="checks">[ &nbsp; ] Boleta &nbsp;&nbsp;&nbsp;&nbsp; [ &nbsp; ] Factura</div>
              <div class="line-fill">RUC / DNI: ________________________</div>
              <div class="line-fill">Razón Social / Nombre:</div>
              <div class="line-fill">___________________________________</div>
            </div>
          `
          : ''
      }
    `
    : ''

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(comanda.codigo)} - ${tituloDocumento}</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 4mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, monospace;
      color: #09090b;
      background: #fff;
      width: 72mm;
      max-width: 100%;
      margin: 0 auto;
      font-size: 11.5px;
      line-height: 1.4;
    }
    .center { text-align: center; }
    .num { font-variant-numeric: tabular-nums; font-family: ui-monospace, monospace; }
    .header {
      padding-bottom: 8px;
      border-bottom: 1px dashed #27272a;
      margin-bottom: 8px;
    }
    .brand {
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }
    .doc-type {
      margin-top: 4px;
      font-size: 12.5px;
      font-weight: 700;
    }
    .doc-sub {
      font-size: 10.5px;
      color: #52525b;
      margin-top: 1px;
    }
    .meta {
      padding-bottom: 8px;
      border-bottom: 1px dashed #27272a;
      margin-bottom: 8px;
      font-size: 11px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }
    .meta-box, .obs-box {
      padding: 6px 0;
      border-bottom: 1px dashed #27272a;
      margin-bottom: 8px;
      font-size: 11px;
    }
    .item {
      padding: 4px 0;
    }
    .item-main {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }
    .item-sub {
      font-size: 10px;
      color: #52525b;
      padding-left: 16px;
    }
    .note {
      font-size: 10.5px;
      padding-left: 16px;
      font-style: italic;
    }
    .item-kds {
      padding: 5px 0;
      border-bottom: 1px dotted #d4d4d8;
    }
    .item-kds-title {
      font-size: 13px;
    }
    .note-kds {
      margin-top: 2px;
      font-size: 11.5px;
      font-weight: 700;
      padding-left: 14px;
    }
    .round-sep {
      margin: 8px 0 6px;
      border-top: 1px dashed #27272a;
      border-bottom: 1px dashed #27272a;
      padding: 3px 0;
      text-align: center;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.05em;
    }
    .totals {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed #27272a;
    }
    .total-final {
      margin-top: 4px;
      padding-top: 4px;
      border-top: 1px solid #09090b;
      font-size: 14px;
      font-weight: 800;
    }
    .precuenta-fill {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px dashed #71717a;
      font-size: 10.5px;
    }
    .checks {
      font-weight: 700;
      margin-bottom: 6px;
    }
    .line-fill {
      margin-top: 5px;
    }
    .footer {
      margin-top: 12px;
      text-align: center;
      font-size: 10px;
      color: #52525b;
    }
  </style>
</head>
<body>
  <div class="header center">
    <div class="brand">Sistema Restaurante</div>
    <div class="doc-type">${tituloDocumento}</div>
    ${subtituloDocumento ? `<div class="doc-sub">${subtituloDocumento}</div>` : ''}
  </div>

  <div class="meta">
    <div class="row">
      <span><strong>Comanda:</strong> ${escapeHtml(comanda.codigo)}</span>
      <span><strong>${escapeHtml(ubicacion)}</strong></span>
    </div>
    <div class="row">
      <span><strong>Fecha:</strong> ${escapeHtml(fechaTexto)}</span>
      <span class="num">${escapeHtml(horaTexto)}</span>
    </div>
    <div><strong>Mozo:</strong> ${escapeHtml(comanda.mozo?.name || '—')}</div>
  </div>

  ${bloqueCliente}

  <div class="items">
    ${htmlIniciales}
    ${htmlAdicionales}
  </div>

  ${bloqueObservaciones}
  ${bloqueTotales}
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  const limpiar = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe)
      }
    }, 500)
  }

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      limpiar()
    }
  }, 120)
}
