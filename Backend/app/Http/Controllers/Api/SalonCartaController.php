<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\Comanda;
use App\Models\ComandaDetalle;
use App\Models\Mesa;
use App\Models\Producto;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalonCartaController extends Controller
{
    public function bootstrap(): JsonResponse
    {
        $mesas = Mesa::with([
            'comandaActiva' => function ($query) {
                $query->with(['mozo:id,name,rol'])->withCount('detalles');
            },
        ])->orderBy('id')->get();

        $categorias = Categoria::where('activo', true)
            ->orderBy('id')
            ->get();

        $productos = Producto::with('categoria:id,nombre,area_preparacion')
            ->orderBy('categoria_id')
            ->orderBy('nombre')
            ->get();

        $mozos = User::where('activo', true)
            ->whereIn('rol', ['mozo', 'admin', 'cajero'])
            ->select(['id', 'name', 'dni', 'rol'])
            ->orderBy('name')
            ->get();

        $ahoraPeru = now('America/Lima');
        $fechaHoyPeru = $ahoraPeru->toDateString();

        $resumen = [
            'fecha_hoy_peru' => $fechaHoyPeru,
            'hora_peru' => $ahoraPeru->format('H:i:s'),
            'mesas_libres' => $mesas->where('estado', 'libre')->count(),
            'mesas_ocupadas' => $mesas->where('estado', 'ocupada')->count(),
            'mesas_reservadas' => $mesas->where('estado', 'reservada')->count(),
            'comandas_activas' => Comanda::whereIn('estado', ['en_preparacion', 'entregada'])->count(),
            'comandas_en_cocina' => Comanda::where('estado', 'en_preparacion')
                ->whereHas('detalles', function ($q) {
                    $q->where('estado_cocina', '!=', 'cancelado')
                        ->whereHas('producto.categoria', fn ($c) => $c->where('area_preparacion', 'cocina'));
                })
                ->count(),
            'pendientes_cocina' => ComandaDetalle::where('estado_cocina', '!=', 'cancelado')
                ->whereHas('comanda', fn ($q) => $q->where('estado', 'en_preparacion'))
                ->whereHas('producto.categoria', fn ($q) => $q->where('area_preparacion', 'cocina'))
                ->count(),
            'precuentas_hoy' => Comanda::whereDate('fecha', $fechaHoyPeru)
                ->where('tipo_comprobante', 'precuenta')
                ->where('estado', '!=', 'anulada')
                ->count(),
            'comandas_pagadas_hoy' => Comanda::where('estado', 'pagada')
                ->whereDate('fecha', $fechaHoyPeru)
                ->count(),
            'ventas_hoy_total' => (float) Comanda::where('estado', 'pagada')
                ->whereDate('fecha', $fechaHoyPeru)
                ->sum('total'),
        ];

        return response()->json([
            'mesas' => $mesas,
            'categorias' => $categorias,
            'productos' => $productos,
            'mozos' => $mozos,
            'resumen' => $resumen,
        ]);
    }

    public function actualizarEstadoMesa(Request $request, Mesa $mesa): JsonResponse
    {
        $validated = $request->validate([
            'estado' => ['required', 'in:libre,reservada'],
        ]);

        if ($mesa->comandaActiva()->exists()) {
            return response()->json([
                'message' => 'No se puede cambiar manualmente el estado de una mesa con una comanda activa.',
            ], 422);
        }

        $mesa->update(['estado' => $validated['estado']]);

        return response()->json($mesa->fresh('comandaActiva'));
    }
}
