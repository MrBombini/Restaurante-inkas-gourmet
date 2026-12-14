<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\Mesa;
use App\Models\Producto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminCatalogoController extends Controller
{
    private function autorizarAdmin(Request $request): ?JsonResponse
    {
        if ($request->user()?->rol !== 'admin') {
            return response()->json([
                'message' => 'Acceso denegado. Solo los administradores pueden gestionar mesas y platos.',
            ], 403);
        }

        return null;
    }

    private function normalizarSugerencias(?array $sugerencias): ?array
    {
        if (empty($sugerencias)) {
            return null;
        }

        $limpias = collect($sugerencias)
            ->map(fn ($s) => trim((string) $s))
            ->filter(fn ($s) => $s !== '')
            ->unique()
            ->values()
            ->all();

        return empty($limpias) ? null : $limpias;
    }

    public function crearMesa(Request $request): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        $validated = $request->validate([
            'numero' => ['required', 'string', 'max:20', 'unique:mesas,numero'],
            'capacidad' => ['required', 'integer', 'min:1', 'max:30'],
        ]);

        $mesa = Mesa::create([
            'numero' => trim($validated['numero']),
            'capacidad' => (int) $validated['capacidad'],
            'estado' => 'libre',
        ]);

        return response()->json($mesa, 201);
    }

    public function actualizarMesa(Request $request, Mesa $mesa): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        $validated = $request->validate([
            'numero' => [
                'sometimes',
                'required',
                'string',
                'max:20',
                Rule::unique('mesas', 'numero')->ignore($mesa->id),
            ],
            'capacidad' => ['sometimes', 'required', 'integer', 'min:1', 'max:30'],
        ]);

        if (isset($validated['numero'])) {
            $validated['numero'] = trim($validated['numero']);
        }

        $mesa->update($validated);

        return response()->json($mesa->fresh('comandaActiva'));
    }

    public function eliminarMesa(Request $request, Mesa $mesa): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        if ($mesa->comandaActiva()->exists()) {
            return response()->json([
                'message' => 'No se puede eliminar una mesa que tiene una comanda activa.',
            ], 422);
        }

        $mesa->delete();

        return response()->json([
            'message' => 'Mesa eliminada correctamente.',
        ]);
    }

    public function crearCategoria(Request $request): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        $validated = $request->validate([
            'nombre' => ['required', 'string', 'max:100'],
            'area_preparacion' => ['nullable', 'in:cocina,bar,ninguna'],
        ]);

        $categoria = Categoria::create([
            'nombre' => trim($validated['nombre']),
            'area_preparacion' => $validated['area_preparacion'] ?? 'cocina',
            'activo' => true,
        ]);

        return response()->json($categoria, 201);
    }

    public function crearProducto(Request $request): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        $validated = $request->validate([
            'categoria_id' => ['required', 'exists:categorias,id'],
            'nombre' => ['required', 'string', 'max:150'],
            'descripcion' => ['nullable', 'string', 'max:500'],
            'precio' => ['required', 'numeric', 'min:0'],
            'stock_actual' => ['nullable', 'integer', 'min:0'],
            'disponible' => ['sometimes', 'boolean'],
            'sugerencias' => ['nullable', 'array'],
            'sugerencias.*' => ['nullable', 'string', 'max:80'],
        ]);

        $producto = Producto::create([
            'categoria_id' => (int) $validated['categoria_id'],
            'nombre' => trim($validated['nombre']),
            'descripcion' => ! empty($validated['descripcion'])
                ? trim($validated['descripcion'])
                : null,
            'sugerencias' => $this->normalizarSugerencias($validated['sugerencias'] ?? null),
            'precio' => round((float) $validated['precio'], 2),
            'stock_actual' => array_key_exists('stock_actual', $validated) && $validated['stock_actual'] !== null
                ? (int) $validated['stock_actual']
                : null,
            'disponible' => $validated['disponible'] ?? true,
        ]);

        return response()->json(
            $producto->load('categoria:id,nombre,area_preparacion'),
            201
        );
    }

    public function actualizarProducto(Request $request, Producto $producto): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        $validated = $request->validate([
            'categoria_id' => ['sometimes', 'required', 'exists:categorias,id'],
            'nombre' => ['sometimes', 'required', 'string', 'max:150'],
            'descripcion' => ['nullable', 'string', 'max:500'],
            'precio' => ['sometimes', 'required', 'numeric', 'min:0'],
            'stock_actual' => ['nullable', 'integer', 'min:0'],
            'disponible' => ['sometimes', 'boolean'],
            'sugerencias' => ['nullable', 'array'],
            'sugerencias.*' => ['nullable', 'string', 'max:80'],
        ]);

        $payload = [];

        if (array_key_exists('categoria_id', $validated)) {
            $payload['categoria_id'] = (int) $validated['categoria_id'];
        }
        if (array_key_exists('nombre', $validated)) {
            $payload['nombre'] = trim($validated['nombre']);
        }
        if (array_key_exists('descripcion', $validated)) {
            $payload['descripcion'] = ! empty($validated['descripcion'])
                ? trim($validated['descripcion'])
                : null;
        }
        if (array_key_exists('precio', $validated)) {
            $payload['precio'] = round((float) $validated['precio'], 2);
        }
        if (array_key_exists('stock_actual', $validated)) {
            $payload['stock_actual'] = $validated['stock_actual'] !== null
                ? (int) $validated['stock_actual']
                : null;
        }
        if (array_key_exists('disponible', $validated)) {
            $payload['disponible'] = (bool) $validated['disponible'];
        }
        if (array_key_exists('sugerencias', $validated)) {
            $payload['sugerencias'] = $this->normalizarSugerencias($validated['sugerencias']);
        }

        $producto->update($payload);

        return response()->json(
            $producto->fresh('categoria:id,nombre,area_preparacion')
        );
    }

    public function eliminarProducto(Request $request, Producto $producto): JsonResponse
    {
        if ($denegado = $this->autorizarAdmin($request)) {
            return $denegado;
        }

        $producto->delete();

        return response()->json([
            'message' => 'Plato retirado de la carta (conservando historial de comandas).',
        ]);
    }
}
