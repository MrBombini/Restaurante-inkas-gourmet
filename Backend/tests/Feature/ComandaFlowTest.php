<?php

namespace Tests\Feature;

use App\Models\Producto;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ComandaFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_flujo_completo_de_comandas_cocina_y_precio_historico(): void
    {
        $this->seed();

        // 1. Login por DNI
        $loginRes = $this->postJson('/api/auth/login', [
            'identificador' => '70000002',
            'password' => 'mozo123',
        ]);
        $loginRes->assertOk()->assertJsonStructure(['token', 'user']);
        $token = $loginRes->json('token');
        $headers = ['Authorization' => "Bearer {$token}"];

        // 2. Bootstrap de salón y carta
        $boot = $this->getJson('/api/bootstrap', $headers)->assertOk()->json();
        $mesaLibre = collect($boot['mesas'])->firstWhere('estado', 'libre');
        $this->assertNotNull($mesaLibre);

        $platoCocina = collect($boot['productos'])->first(
            fn ($p) => ($p['categoria']['area_preparacion'] ?? '') === 'cocina'
        );
        $bebidaDirecta = collect($boot['productos'])->first(
            fn ($p) => ($p['categoria']['area_preparacion'] ?? '') === 'ninguna'
        );

        $stockInicial = $bebidaDirecta['stock_actual'];
        $precioHistoricoPlato = (float) $platoCocina['precio'];

        // 3. Crear nueva comanda en salón
        $crearRes = $this->postJson('/api/comandas', [
            'tipo' => 'salon',
            'mesa_id' => $mesaLibre['id'],
            'descuento' => 2.00,
            'observaciones' => 'Sin demora',
            'detalles' => [
                [
                    'producto_id' => $platoCocina['id'],
                    'cantidad' => 1,
                    'nota_cocina' => 'Sin cebolla, término medio',
                ],
                [
                    'producto_id' => $bebidaDirecta['id'],
                    'cantidad' => 2,
                    'nota_cocina' => 'Bien fría',
                ],
            ],
        ], $headers);

        $crearRes->assertCreated();
        $comanda = $crearRes->json();
        $this->assertEquals('ocupada', $comanda['mesa']['estado']);
        $this->assertEquals('en_preparacion', $comanda['estado']);

        // Verificar descuento de stock directo en bebida embotellada
        $this->assertEquals($stockInicial - 2, Producto::find($bebidaDirecta['id'])->stock_actual);

        // 4. Pantalla de cocina filtra solo fogones y omite bebidas embotelladas ('ninguna')
        $colaCocina = $this->getJson('/api/cocina/cola?area=cocina', $headers)->assertOk()->json();
        $ticketCocina = collect($colaCocina)->firstWhere('id', $comanda['id']);
        $this->assertNotNull($ticketCocina);
        $this->assertCount(1, $ticketCocina['detalles']);
        $detallePlatoId = $ticketCocina['detalles'][0]['id'];

        // 5. Avanzar plato en cocina a 'listo' -> comanda pasa automáticamente a 'lista'
        $this->patchJson("/api/comanda-detalles/{$detallePlatoId}/estado", [
            'estado_cocina' => 'listo',
        ], $headers)->assertOk()->assertJsonPath('estado', 'lista');

        // 6. Integridad histórica: cambiar precio y hacer softDelete del producto no altera la comanda
        $modeloPlato = Producto::find($platoCocina['id']);
        $modeloPlato->update(['precio' => $precioHistoricoPlato + 15.00]);
        $modeloPlato->delete();

        // 7. Cobrar comanda -> libera la mesa y conserva precio congelado + producto eliminado suavemente
        $pagadaRes = $this->patchJson("/api/comandas/{$comanda['id']}/estado", [
            'estado' => 'pagada',
        ], $headers)->assertOk();

        $this->assertEquals('pagada', $pagadaRes->json('estado'));
        $this->assertNotNull($pagadaRes->json('cerrada_at'));

        $bootFinal = $this->getJson('/api/bootstrap', $headers)->assertOk()->json();
        $mesaLiberada = collect($bootFinal['mesas'])->firstWhere('id', $mesaLibre['id']);
        $this->assertEquals('libre', $mesaLiberada['estado']);

        $detalleHistorico = collect($pagadaRes->json('detalles'))->firstWhere('id', $detallePlatoId);
        $this->assertEquals($precioHistoricoPlato, (float) $detalleHistorico['precio_unitario']);
        $this->assertEquals($platoCocina['nombre'], $detalleHistorico['producto']['nombre']);
    }
}
