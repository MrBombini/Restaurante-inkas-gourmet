<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Comanda;
use App\Models\ComandaDetalle;
use App\Models\Mesa;
use App\Models\Producto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ComandaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $esPaginado = $request->boolean('paginado') || $request->has('per_page') || $request->has('page');

        $query = Comanda::with([
            'mesa:id,numero,capacidad,estado',
            'mozo:id,name,dni,rol',
        ])->withCount('detalles');

        if (! $esPaginado) {
            $query->with('detalles.producto.categoria');
        }

        if ($request->filled('fecha')) {
            $query->whereDate('fecha', (string) $request->string('fecha'));
        }

        if ($request->boolean('solo_activas')) {
            $query->whereNotIn('estado', ['pagada', 'anulada']);
        }

        if ($request->filled('estado')) {
            $query->where('estado', (string) $request->string('estado'));
        }

        if ($request->filled('tipo')) {
            $query->where('tipo', (string) $request->string('tipo'));
        }

        if ($request->filled('tipo_comprobante')) {
            $query->where('tipo_comprobante', (string) $request->string('tipo_comprobante'));
        }

        if ($request->filled('mesa_id')) {
            $query->where('mesa_id', $request->integer('mesa_id'));
        }

        if ($request->filled('q')) {
            $termino = trim((string) $request->string('q'));
            $query->where(function ($sub) use ($termino) {
                $sub->where('codigo', 'like', "%{$termino}%")
                    ->orWhere('numero_comprobante', 'like', "%{$termino}%")
                    ->orWhere('cliente_nombre', 'like', "%{$termino}%")
                    ->orWhere('cliente_documento', 'like', "%{$termino}%")
                    ->orWhereHas('mesa', fn ($m) => $m->where('numero', 'like', "%{$termino}%"))
                    ->orWhereHas('mozo', fn ($u) => $u->where('name', 'like', "%{$termino}%"));
            });
        }

        $query->orderByRaw("CASE WHEN estado IN ('pagada', 'anulada') THEN 1 ELSE 0 END")
            ->orderByDesc('fecha')
            ->orderByDesc('hora')
            ->orderByDesc('id');

        if ($esPaginado) {
            $perPage = min(max((int) $request->input('per_page', 15), 5), 50);
            $paginator = $query->paginate($perPage);

            // Resumen contable del día filtrado (en hora peruana)
            $fechaFiltro = $request->filled('fecha')
                ? (string) $request->string('fecha')
                : null;

            $baseDia = Comanda::query();
            if ($fechaFiltro) {
                $baseDia->whereDate('fecha', $fechaFiltro);
            }

            $resumenDia = [
                'fecha' => $fechaFiltro,
                'fecha_hoy_peru' => now('America/Lima')->toDateString(),
                'precuentas' => (clone $baseDia)
                    ->where('estado', '!=', 'anulada')
                    ->where('tipo_comprobante', 'precuenta')
                    ->count(),
                'boletas' => (clone $baseDia)
                    ->where('estado', '!=', 'anulada')
                    ->where('tipo_comprobante', 'boleta')
                    ->count(),
                'facturas' => (clone $baseDia)
                    ->where('estado', '!=', 'anulada')
                    ->where('tipo_comprobante', 'factura')
                    ->count(),
                'total_pagado' => (float) (clone $baseDia)
                    ->where('estado', 'pagada')
                    ->sum('total'),
                'total_por_cobrar' => (float) (clone $baseDia)
                    ->whereNotIn('estado', ['pagada', 'anulada'])
                    ->sum('total'),
            ];

            return response()->json([
                'data' => $paginator->items(),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'has_more' => $paginator->hasMorePages(),
                    'resumen_dia' => $resumenDia,
                ],
            ]);
        }

        return response()->json($query->limit(100)->get());
    }

    public function show(Comanda $comanda): JsonResponse
    {
        $comanda->load([
            'mesa',
            'mozo:id,name,dni,rol',
            'detalles.producto.categoria',
        ]);

        return response()->json($comanda);
    }

    public function colaCocina(Request $request): JsonResponse
    {
        $area = $request->query('area', 'todas'); // cocina | bar | todas

        $comandas = Comanda::with([
            'mesa',
            'mozo:id,name,rol',
            'detalles' => function ($query) use ($area) {
                $query->where('estado_cocina', '!=', 'cancelado')
                    ->with('producto.categoria');

                if (in_array($area, ['cocina', 'bar'], true)) {
                    $query->whereHas('producto.categoria', fn ($q) => $q->where('area_preparacion', $area));
                } else {
                    $query->whereHas('producto.categoria', fn ($q) => $q->whereIn('area_preparacion', ['cocina', 'bar']));
                }
            },
        ])
            ->where('estado', 'en_preparacion')
            ->orderBy('created_at')
            ->get()
            ->filter(fn (Comanda $comanda) => $comanda->detalles->isNotEmpty())
            ->values();

        return response()->json($comandas);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'tipo' => ['required', 'in:salon,llevar,delivery'],
            'mesa_id' => ['nullable', 'exists:mesas,id'],
            'mozo_id' => ['nullable', 'exists:users,id'],
            'descuento' => ['nullable', 'numeric', 'min:0'],
            'observaciones' => ['nullable', 'string', 'max:1000'],
            'enviar_cocina' => ['nullable', 'boolean'],
            'detalles' => ['required', 'array', 'min:1'],
            'detalles.*.producto_id' => ['required', 'exists:productos,id'],
            'detalles.*.cantidad' => ['required', 'integer', 'min:1'],
            'detalles.*.nota_cocina' => ['nullable', 'string', 'max:255'],
        ]);

        if ($validated['tipo'] === 'salon' && empty($validated['mesa_id'])) {
            return response()->json([
                'message' => 'Debes seleccionar una mesa para pedidos en salón.',
            ], 422);
        }

        $mozoId = $validated['mozo_id'] ?? $request->user()?->id;
        if (! $mozoId) {
            return response()->json([
                'message' => 'No se pudo identificar al mozo responsable.',
            ], 422);
        }

        $enviarCocina = $validated['enviar_cocina'] ?? true;

        $comanda = DB::transaction(function () use ($validated, $mozoId, $enviarCocina) {
            $mesaId = $validated['tipo'] === 'salon' ? $validated['mesa_id'] : null;

            if ($mesaId) {
                $mesa = Mesa::lockForUpdate()->findOrFail($mesaId);
                $ocupada = Comanda::where('mesa_id', $mesa->id)
                    ->whereNotIn('estado', ['pagada', 'anulada'])
                    ->exists();

                if ($ocupada) {
                    throw ValidationException::withMessages([
                        'mesa_id' => ["La {$mesa->numero} ya tiene una pre-cuenta activa. Agrégale platos a su comanda actual."],
                    ]);
                }

                $mesa->update(['estado' => 'ocupada']);
            }

            $ahoraPeru = now('America/Lima');

            $comanda = Comanda::create([
                'codigo' => Comanda::generarCodigo(),
                'fecha' => $ahoraPeru->toDateString(),
                'hora' => $ahoraPeru->format('H:i:s'),
                'mesa_id' => $mesaId,
                'mozo_id' => $mozoId,
                'tipo' => $validated['tipo'],
                'estado' => 'en_preparacion',
                'tipo_comprobante' => 'precuenta',
                'subtotal' => 0,
                'descuento' => $validated['descuento'] ?? 0,
                'total' => 0,
                'observaciones' => $validated['observaciones'] ?? null,
            ]);

            foreach ($validated['detalles'] as $item) {
                $producto = Producto::with('categoria')->lockForUpdate()->findOrFail($item['producto_id']);

                if (! $producto->disponible) {
                    throw ValidationException::withMessages([
                        'detalles' => ["El producto '{$producto->nombre}' no está disponible en este momento."],
                    ]);
                }

                if ($producto->stock_actual !== null) {
                    if ($producto->stock_actual < $item['cantidad']) {
                        throw ValidationException::withMessages([
                            'detalles' => ["Stock insuficiente para '{$producto->nombre}' (Disponible: {$producto->stock_actual})."],
                        ]);
                    }
                    $producto->decrement('stock_actual', $item['cantidad']);
                }

                $precioUnitario = (float) $producto->precio;
                $subtotalItem = round($precioUnitario * (int) $item['cantidad'], 2);

                $comanda->detalles()->create([
                    'producto_id' => $producto->id,
                    'cantidad' => (int) $item['cantidad'],
                    'precio_unitario' => $precioUnitario,
                    'subtotal' => $subtotalItem,
                    'estado_cocina' => 'pendiente',
                    'nota_cocina' => ! empty($item['nota_cocina']) ? trim($item['nota_cocina']) : null,
                    'es_adicional' => false,
                    'ronda' => 1,
                ]);
            }

            $comanda->recalcularTotales();

            return $comanda;
        });

        return response()->json(
            $comanda->load(['mesa', 'mozo:id,name,dni,rol', 'detalles.producto.categoria']),
            201
        );
    }

    public function agregarDetalles(Request $request, Comanda $comanda): JsonResponse
    {
        if (in_array($comanda->estado, ['pagada', 'anulada'], true)) {
            return response()->json([
                'message' => 'No se pueden agregar ítems a una comanda cerrada o anulada.',
            ], 422);
        }

        $validated = $request->validate([
            'detalles' => ['required', 'array', 'min:1'],
            'detalles.*.producto_id' => ['required', 'exists:productos,id'],
            'detalles.*.cantidad' => ['required', 'integer', 'min:1'],
            'detalles.*.nota_cocina' => ['nullable', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($comanda, $validated) {
            $siguienteRonda = max(2, ((int) $comanda->detalles()->max('ronda')) + 1);

            foreach ($validated['detalles'] as $item) {
                $producto = Producto::with('categoria')->lockForUpdate()->findOrFail($item['producto_id']);

                if (! $producto->disponible) {
                    throw ValidationException::withMessages([
                        'detalles' => ["El producto '{$producto->nombre}' no está disponible."],
                    ]);
                }

                if ($producto->stock_actual !== null) {
                    if ($producto->stock_actual < $item['cantidad']) {
                        throw ValidationException::withMessages([
                            'detalles' => ["Stock insuficiente para '{$producto->nombre}' (Disponible: {$producto->stock_actual})."],
                        ]);
                    }
                    $producto->decrement('stock_actual', $item['cantidad']);
                }

                $precioUnitario = (float) $producto->precio;
                $subtotalItem = round($precioUnitario * (int) $item['cantidad'], 2);

                $comanda->detalles()->create([
                    'producto_id' => $producto->id,
                    'cantidad' => (int) $item['cantidad'],
                    'precio_unitario' => $precioUnitario,
                    'subtotal' => $subtotalItem,
                    'estado_cocina' => 'pendiente',
                    'nota_cocina' => ! empty($item['nota_cocina']) ? trim($item['nota_cocina']) : null,
                    'es_adicional' => true,
                    'ronda' => $siguienteRonda,
                ]);
            }

            // Al agregar nuevos ítems vuelve a En cocina (pre-cuenta)
            $comanda->update([
                'estado' => 'en_preparacion',
                'tipo_comprobante' => 'precuenta',
            ]);

            $comanda->recalcularTotales();
        });

        return response()->json(
            $comanda->fresh(['mesa', 'mozo:id,name,dni,rol', 'detalles.producto.categoria'])
        );
    }

    public function actualizar(Request $request, Comanda $comanda): JsonResponse
    {
        if (in_array($comanda->estado, ['pagada', 'anulada'], true)) {
            return response()->json([
                'message' => 'No se puede modificar los montos de una comanda cerrada o anulada.',
            ], 422);
        }

        $validated = $request->validate([
            'descuento' => ['sometimes', 'numeric', 'min:0'],
            'observaciones' => ['nullable', 'string', 'max:1000'],
            'mozo_id' => ['sometimes', 'exists:users,id'],
        ]);

        DB::transaction(function () use ($comanda, $validated) {
            $comanda->update($validated);
            $comanda->recalcularTotales();
        });

        return response()->json(
            $comanda->fresh(['mesa', 'mozo:id,name,dni,rol', 'detalles.producto.categoria'])
        );
    }

    public function cambiarEstado(Request $request, Comanda $comanda): JsonResponse
    {
        $validated = $request->validate([
            'estado' => ['required', 'in:en_preparacion,entregada,pagada,anulada'],
            'tipo_comprobante' => ['sometimes', 'in:precuenta,boleta,factura'],
            'cliente_documento' => ['nullable', 'string', 'max:20'],
            'cliente_nombre' => ['nullable', 'string', 'max:150'],
        ]);

        if (in_array($comanda->estado, ['pagada', 'anulada'], true)) {
            return response()->json([
                'message' => 'Esta comanda ya fue cerrada.',
            ], 422);
        }

        $nuevoEstado = $validated['estado'];
        $tipoComprobante = $validated['tipo_comprobante'] ?? $comanda->tipo_comprobante ?? 'precuenta';

        if ($nuevoEstado === 'pagada') {
            if ($comanda->estado !== 'entregada') {
                return response()->json([
                    'message' => 'No se puede pagar el pedido mientras no haya sido entregado por completo.',
                ], 422);
            }

            if (! in_array($tipoComprobante, ['boleta', 'factura'], true)) {
                return response()->json([
                    'message' => 'En Pre-cuenta no se puede cobrar. Selecciona Boleta o Factura para registrar el pago.',
                ], 422);
            }

            if ($tipoComprobante === 'factura' && empty(trim((string) ($validated['cliente_documento'] ?? '')))) {
                return response()->json([
                    'message' => 'Para emitir Factura debes ingresar el RUC del cliente.',
                ], 422);
            }
        }

        DB::transaction(function () use ($comanda, $nuevoEstado, $tipoComprobante, $validated) {
            $comanda->load('detalles.producto');

            // En cocina y Entregado siempre se mantienen como Pre-cuenta
            if ($nuevoEstado === 'en_preparacion') {
                $comanda->detalles()
                    ->where('estado_cocina', '!=', 'cancelado')
                    ->update(['estado_cocina' => 'pendiente']);
                $comanda->update([
                    'estado' => 'en_preparacion',
                    'tipo_comprobante' => 'precuenta',
                ]);
                return;
            }

            // Marca toda la comanda entregada de una sola vez (sigue siendo Pre-cuenta)
            if ($nuevoEstado === 'entregada') {
                $comanda->detalles()
                    ->where('estado_cocina', '!=', 'cancelado')
                    ->update(['estado_cocina' => 'entregado']);
                $comanda->update([
                    'estado' => 'entregada',
                    'tipo_comprobante' => 'precuenta',
                ]);
                return;
            }

            if ($nuevoEstado === 'pagada') {
                $comanda->detalles()
                    ->where('estado_cocina', '!=', 'cancelado')
                    ->update(['estado_cocina' => 'entregado']);

                $numeroComprobante = $comanda->numero_comprobante;
                if (in_array($tipoComprobante, ['boleta', 'factura'], true) && ! $numeroComprobante) {
                    $numeroComprobante = Comanda::generarNumeroComprobante($tipoComprobante);
                }

                $comanda->update([
                    'estado' => 'pagada',
                    'tipo_comprobante' => $tipoComprobante,
                    'numero_comprobante' => $tipoComprobante === 'precuenta' ? null : $numeroComprobante,
                    'cliente_documento' => ! empty($validated['cliente_documento'])
                        ? trim($validated['cliente_documento'])
                        : $comanda->cliente_documento,
                    'cliente_nombre' => ! empty($validated['cliente_nombre'])
                        ? trim($validated['cliente_nombre'])
                        : $comanda->cliente_nombre,
                    'cerrada_at' => now('America/Lima'),
                ]);

                $this->liberarMesaSiCorresponde($comanda->mesa_id, $comanda->id);
                return;
            }

            if ($nuevoEstado === 'anulada') {
                foreach ($comanda->detalles as $detalle) {
                    if ($detalle->estado_cocina !== 'cancelado' && $detalle->producto && $detalle->producto->stock_actual !== null) {
                        $detalle->producto->increment('stock_actual', $detalle->cantidad);
                    }
                }

                $comanda->detalles()
                    ->where('estado_cocina', '!=', 'cancelado')
                    ->update(['estado_cocina' => 'cancelado']);

                $comanda->update([
                    'estado' => 'anulada',
                    'cerrada_at' => now('America/Lima'),
                ]);

                $this->liberarMesaSiCorresponde($comanda->mesa_id, $comanda->id);
                return;
            }

            $comanda->update(['estado' => $nuevoEstado]);
        });

        return response()->json(
            $comanda->fresh(['mesa', 'mozo:id,name,dni,rol', 'detalles.producto.categoria'])
        );
    }

    /**
     * Convierte una pre-cuenta (abierta o ya cobrada como pre-cuenta) en Boleta o Factura,
     * o actualiza el tipo de comprobante elegido antes de emitir.
     */
    public function definirComprobante(Request $request, Comanda $comanda): JsonResponse
    {
        if ($comanda->estado === 'anulada') {
            return response()->json([
                'message' => 'No se puede emitir comprobante de una comanda anulada.',
            ], 422);
        }

        if ($comanda->estado === 'pagada' && in_array($comanda->tipo_comprobante, ['boleta', 'factura'], true)) {
            return response()->json([
                'message' => "Esta comanda ya tiene emitida la {$comanda->tipo_comprobante} {$comanda->numero_comprobante}.",
            ], 422);
        }

        $validated = $request->validate([
            'tipo_comprobante' => ['required', 'in:precuenta,boleta,factura'],
            'cliente_documento' => ['nullable', 'string', 'max:20'],
            'cliente_nombre' => ['nullable', 'string', 'max:150'],
        ]);

        if ($validated['tipo_comprobante'] === 'factura' && empty(trim((string) ($validated['cliente_documento'] ?? '')))) {
            return response()->json([
                'message' => 'Para convertir a Factura es obligatorio indicar el RUC.',
            ], 422);
        }

        DB::transaction(function () use ($comanda, $validated) {
            $tipo = $validated['tipo_comprobante'];
            $numero = null;

            if (in_array($tipo, ['boleta', 'factura'], true)) {
                $numero = Comanda::generarNumeroComprobante($tipo);
            }

            $comanda->update([
                'tipo_comprobante' => $tipo,
                'numero_comprobante' => $numero,
                'cliente_documento' => ! empty($validated['cliente_documento'])
                    ? trim($validated['cliente_documento'])
                    : null,
                'cliente_nombre' => ! empty($validated['cliente_nombre'])
                    ? trim($validated['cliente_nombre'])
                    : null,
            ]);
        });

        return response()->json(
            $comanda->fresh(['mesa', 'mozo:id,name,dni,rol', 'detalles.producto.categoria'])
        );
    }

    public function cambiarEstadoDetalle(Request $request, ComandaDetalle $detalle): JsonResponse
    {
        $validated = $request->validate([
            'estado_cocina' => ['required', 'in:pendiente,preparando,listo,entregado,cancelado'],
        ]);

        $comanda = $detalle->comanda;

        if (in_array($comanda->estado, ['pagada', 'anulada'], true)) {
            return response()->json([
                'message' => 'No se puede cambiar ítems de una comanda cerrada.',
            ], 422);
        }

        $nuevoEstado = $validated['estado_cocina'];

        DB::transaction(function () use ($detalle, $comanda, $nuevoEstado) {
            $producto = Producto::lockForUpdate()->withTrashed()->find($detalle->producto_id);
            $estadoAnterior = $detalle->estado_cocina;

            if ($estadoAnterior !== 'cancelado' && $nuevoEstado === 'cancelado') {
                if ($producto && $producto->stock_actual !== null) {
                    $producto->increment('stock_actual', $detalle->cantidad);
                }
            } elseif ($estadoAnterior === 'cancelado' && $nuevoEstado !== 'cancelado') {
                if ($producto && $producto->stock_actual !== null) {
                    if ($producto->stock_actual < $detalle->cantidad) {
                        throw ValidationException::withMessages([
                            'estado_cocina' => ["No hay stock suficiente para reactivar '{$producto->nombre}'."],
                        ]);
                    }
                    $producto->decrement('stock_actual', $detalle->cantidad);
                }
            }

            $detalle->update(['estado_cocina' => $nuevoEstado]);
            $comanda->recalcularTotales();

            $activos = $comanda->detalles()
                ->where('estado_cocina', '!=', 'cancelado')
                ->get();

            if ($activos->isEmpty()) {
                return;
            }

            if ($activos->every(fn ($d) => $d->estado_cocina === 'entregado')) {
                $comanda->update(['estado' => 'entregada']);
                return;
            }

            if ($activos->every(fn ($d) => in_array($d->estado_cocina, ['listo', 'entregado'], true))) {
                $comanda->update(['estado' => 'lista']);
                return;
            }

            if ($activos->contains(fn ($d) => in_array($d->estado_cocina, ['preparando', 'listo'], true)) || $comanda->estado === 'lista') {
                $comanda->update(['estado' => 'en_preparacion']);
            }
        });

        return response()->json(
            $comanda->fresh(['mesa', 'mozo:id,name,dni,rol', 'detalles.producto.categoria'])
        );
    }

    private function liberarMesaSiCorresponde(?int $mesaId, int $comandaCerradaId): void
    {
        if (! $mesaId) {
            return;
        }

        $tieneOtraActiva = Comanda::where('mesa_id', $mesaId)
            ->where('id', '!=', $comandaCerradaId)
            ->whereNotIn('estado', ['pagada', 'anulada'])
            ->exists();

        if (! $tieneOtraActiva) {
            Mesa::where('id', $mesaId)->update(['estado' => 'libre']);
        }
    }
}
