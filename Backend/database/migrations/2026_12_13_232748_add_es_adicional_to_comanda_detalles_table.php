<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('comanda_detalles', function (Blueprint $table) {
            $table->boolean('es_adicional')->default(false)->after('nota_cocina');
            $table->unsignedSmallInteger('ronda')->default(1)->after('es_adicional');
        });
    }

    public function down(): void
    {
        Schema::table('comanda_detalles', function (Blueprint $table) {
            $table->dropColumn(['es_adicional', 'ronda']);
        });
    }
};
