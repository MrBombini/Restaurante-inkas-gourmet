<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Comanda extends Model
{
    protected $table = 'comandas';

    protected $fillable = [
        'codigo',
        'fecha',
        'hora',
        'mesa_id',
        'mozo_id',
        'tipo',
        'estado',
        'tipo_comprobante',
        'numero_comprobante',
        'cliente_documento',
        'cliente_nombre',
        'subtotal',
        'descuento',
        'total',
        'observaciones',
        'cerrada_at',
    ];

    protected function casts(): array
    {
        return [
            'fecha' => 'date:Y-m-d',
            'subtotal' => 'decimal:2',
            'descuento' => 'decimal:2',
            'total' => 'decimal:2',
            'cerrada_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Comanda $comanda) {
            $ahoraPeru = now('America/Lima');
            $comanda->fecha ??= $ahoraPeru->toDateString();
            $comanda->hora ??= $ahoraPeru->format('H:i:s');
            $comanda->tipo_comprobante ??= 'precuenta';
        });
    }

    public function mesa(): BelongsTo
    {
        return $this->belongsTo(Mesa::class, 'mesa_id');
    }

    public function mozo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mozo_id');
    }

    public function detalles(): HasMany
    {
        return $this->hasMany(ComandaDetalle::class, 'comanda_id');
    }

    public static function generarCodigo(): string
    {
        $ultimoId = (int) static::lockForUpdate()->max('id');
        return 'CMD-' . str_pad((string) ($ultimoId + 1), 4, '0', STR_PAD_LEFT);
    }

    public static function generarNumeroComprobante(string $tipo): ?string
    {
        if (! in_array($tipo, ['boleta', 'factura'], true)) {
            return null;
        }

        $serie = $tipo === 'factura' ? 'F001' : 'B001';
        $ultimo = static::lockForUpdate()
            ->where('tipo_comprobante', $tipo)
            ->whereNotNull('numero_comprobante')
            ->where('numero_comprobante', 'like', "{$serie}-%")
            ->orderByDesc('numero_comprobante')
            ->value('numero_comprobante');

        $correlativo = 1;
        if ($ultimo && str_contains($ultimo, '-')) {
            $partes = explode('-', $ultimo);
            $correlativo = ((int) end($partes)) + 1;
        }

        return $serie . '-' . str_pad((string) $correlativo, 6, '0', STR_PAD_LEFT);
    }

    public function recalcularTotales(): void
    {
        $subtotal = (float) $this->detalles()
            ->where('estado_cocina', '!=', 'cancelado')
            ->sum('subtotal');

        $descuento = min((float) $this->descuento, $subtotal);
        $total = max(0, round($subtotal - $descuento, 2));

        $this->update([
            'subtotal' => round($subtotal, 2),
            'descuento' => round($descuento, 2),
            'total' => $total,
        ]);
    }
}
