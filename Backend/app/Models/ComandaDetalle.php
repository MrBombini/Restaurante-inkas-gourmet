<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ComandaDetalle extends Model
{
    protected $table = 'comanda_detalles';

    protected $fillable = [
        'comanda_id',
        'producto_id',
        'cantidad',
        'precio_unitario',
        'subtotal',
        'estado_cocina',
        'nota_cocina',
        'es_adicional',
        'ronda',
    ];

    protected function casts(): array
    {
        return [
            'cantidad' => 'integer',
            'precio_unitario' => 'decimal:2',
            'subtotal' => 'decimal:2',
            'es_adicional' => 'boolean',
            'ronda' => 'integer',
        ];
    }

    public function comanda(): BelongsTo
    {
        return $this->belongsTo(Comanda::class, 'comanda_id');
    }

    public function producto(): BelongsTo
    {
        return $this->belongsTo(Producto::class, 'producto_id')->withTrashed();
    }
}
