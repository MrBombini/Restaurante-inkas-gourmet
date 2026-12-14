<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('productos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('categoria_id')->constrained('categorias')->restrictOnDelete();
            $table->string('nombre', 150);
            $table->text('descripcion')->nullable();
            $table->decimal('precio', 10, 2);
            $table->integer('stock_actual')->nullable(); // Null si se controla por receta/insumos luego
            $table->boolean('disponible')->default(true);
            $table->timestamps();
            $table->softDeletes(); // Evita romper comandas pasadas si se elimina un plato
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('productos');
    }
};
