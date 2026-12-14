<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comandas', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 20)->unique(); // Ej: CMD-0001
            $table->foreignId('mesa_id')->nullable()->constrained('mesas')->nullOnDelete(); // Null si es para llevar
            $table->foreignId('mozo_id')->constrained('users')->restrictOnDelete();
            $table->enum('tipo', ['salon', 'llevar', 'delivery'])->default('salon');
            $table->enum('estado', ['abierta', 'en_preparacion', 'lista', 'entregada', 'pagada', 'anulada'])->default('abierta');
            $table->decimal('subtotal', 10, 2)->default(0);
            $table->decimal('descuento', 10, 2)->default(0);
            $table->decimal('total', 10, 2)->default(0);
            $table->text('observaciones')->nullable();
            $table->timestamp('cerrada_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comandas');
    }
};
