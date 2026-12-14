<?php

use App\Http\Controllers\Api\AdminCatalogoController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ComandaController;
use App\Http\Controllers\Api\SalonCartaController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/usuarios', [AuthController::class, 'usuarios']);

    Route::get('/bootstrap', [SalonCartaController::class, 'bootstrap']);
    Route::patch('/mesas/{mesa}/estado', [SalonCartaController::class, 'actualizarEstadoMesa']);

    Route::get('/cocina/cola', [ComandaController::class, 'colaCocina']);

    Route::get('/comandas', [ComandaController::class, 'index']);
    Route::post('/comandas', [ComandaController::class, 'store']);
    Route::get('/comandas/{comanda}', [ComandaController::class, 'show']);
    Route::patch('/comandas/{comanda}', [ComandaController::class, 'actualizar']);
    Route::post('/comandas/{comanda}/detalles', [ComandaController::class, 'agregarDetalles']);
    Route::patch('/comandas/{comanda}/estado', [ComandaController::class, 'cambiarEstado']);
    Route::patch('/comandas/{comanda}/comprobante', [ComandaController::class, 'definirComprobante']);

    Route::patch('/comanda-detalles/{detalle}/estado', [ComandaController::class, 'cambiarEstadoDetalle']);

    // Gestión exclusiva para rol Administrador (Mesas, Categorías y Platos con sugerencias)
    Route::prefix('admin')->group(function () {
        Route::post('/mesas', [AdminCatalogoController::class, 'crearMesa']);
        Route::patch('/mesas/{mesa}', [AdminCatalogoController::class, 'actualizarMesa']);
        Route::delete('/mesas/{mesa}', [AdminCatalogoController::class, 'eliminarMesa']);

        Route::post('/categorias', [AdminCatalogoController::class, 'crearCategoria']);

        Route::post('/productos', [AdminCatalogoController::class, 'crearProducto']);
        Route::patch('/productos/{producto}', [AdminCatalogoController::class, 'actualizarProducto']);
        Route::delete('/productos/{producto}', [AdminCatalogoController::class, 'eliminarProducto']);
    });
});
