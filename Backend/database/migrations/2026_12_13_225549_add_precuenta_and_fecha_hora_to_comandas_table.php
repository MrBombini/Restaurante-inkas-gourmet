<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('comandas', function (Blueprint $table) {
            $table->date('fecha')->nullable()->after('codigo')->index();
            $table->string('hora', 8)->nullable()->after('fecha');
            $table->enum('tipo_comprobante', ['precuenta', 'boleta', 'factura'])
                ->default('precuenta')
                ->after('estado');
            $table->string('numero_comprobante', 30)->nullable()->unique()->after('tipo_comprobante');
            $table->string('cliente_documento', 20)->nullable()->after('numero_comprobante');
            $table->string('cliente_nombre', 150)->nullable()->after('cliente_documento');
        });
    }

    public function down(): void
    {
        Schema::table('comandas', function (Blueprint $table) {
            $table->dropColumn([
                'fecha',
                'hora',
                'tipo_comprobante',
                'numero_comprobante',
                'cliente_documento',
                'cliente_nombre',
            ]);
        });
    }
};
