<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Mesa extends Model
{
    protected $table = 'mesas';

    protected $fillable = [
        'numero',
        'capacidad',
        'estado',
    ];

    protected function casts(): array
    {
        return [
            'capacidad' => 'integer',
        ];
    }

    public function comandas(): HasMany
    {
        return $this->hasMany(Comanda::class, 'mesa_id');
    }

    public function comandaActiva(): HasOne
    {
        return $this->hasOne(Comanda::class, 'mesa_id')
            ->whereNotIn('estado', ['pagada', 'anulada'])
            ->latestOfMany();
    }
}
