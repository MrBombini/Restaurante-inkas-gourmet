<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'identificador' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['identificador'])
            ->orWhere('dni', $credentials['identificador'])
            ->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Credenciales incorrectas. Verifica tu correo/DNI y contraseña.',
            ], 401);
        }

        if (! $user->activo) {
            return response()->json([
                'message' => 'Esta cuenta de empleado se encuentra inactiva.',
            ], 403);
        }

        $token = $user->createToken('restaurante-pos')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function usuarios(): JsonResponse
    {
        $users = User::where('activo', true)
            ->select(['id', 'name', 'dni', 'email', 'rol', 'codigo_qr'])
            ->orderByRaw("CASE rol WHEN 'admin' THEN 1 WHEN 'mozo' THEN 2 WHEN 'cocina' THEN 3 WHEN 'cajero' THEN 4 ELSE 5 END")
            ->get();

        return response()->json($users);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Sesión cerrada correctamente.',
        ]);
    }
}
