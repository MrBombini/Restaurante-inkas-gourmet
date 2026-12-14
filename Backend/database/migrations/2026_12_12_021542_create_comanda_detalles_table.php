<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comanda_detalles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comanda_id')->constrained('comandas')->cascadeOnDelete();
            $table->foreignId('producto_id')->constrained('productos')->restrictOnDelete();
            $table->unsignedInteger('cantidad');
            $table->decimal('precio_unitario', 10, 2); // Congela el precio al momento del pedido
            $table->decimal('subtotal', 10, 2);
            $table->enum('estado_cocina', ['pendiente', 'preparando', 'listo', 'entregado', 'cancelado'])->default('pendiente');
            $table->string('nota_cocina', 255)->nullable(); // Ej: "Sin ají", "Para llevar"
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comanda_detalles');
    }
};
