<?php

namespace Database\Seeders;

use App\Models\Categoria;
use App\Models\Comanda;
use App\Models\Mesa;
use App\Models\Producto;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::create([
            'name' => 'Administrador',
            'dni' => '70000001',
            'email' => 'admin@restaurante.com',
            'password' => Hash::make('admin123'),
            'rol' => 'admin',
            'codigo_qr' => 'QR-ADMIN-70000001',
            'activo' => true,
        ]);

        $mozo1 = User::create([
            'name' => 'Juan Pérez',
            'dni' => '70000002',
            'email' => 'mozo@restaurante.com',
            'password' => Hash::make('mozo123'),
            'rol' => 'mozo',
            'codigo_qr' => 'QR-MOZO-70000002',
            'activo' => true,
        ]);

        // Mesas del salón
        $mesasData = [
            ['numero' => 'Mesa 1', 'capacidad' => 4, 'estado' => 'ocupada'],
            ['numero' => 'Mesa 2', 'capacidad' => 4, 'estado' => 'libre'],
            ['numero' => 'Mesa 3', 'capacidad' => 2, 'estado' => 'ocupada'],
            ['numero' => 'Mesa 4', 'capacidad' => 6, 'estado' => 'libre'],
            ['numero' => 'Mesa 5', 'capacidad' => 4, 'estado' => 'libre'],
            ['numero' => 'Mesa 6', 'capacidad' => 8, 'estado' => 'libre'],
            ['numero' => 'Terraza 1', 'capacidad' => 4, 'estado' => 'libre'],
            ['numero' => 'Terraza 2', 'capacidad' => 6, 'estado' => 'reservada'],
            ['numero' => 'Barra 1', 'capacidad' => 2, 'estado' => 'libre'],
            ['numero' => 'Barra 2', 'capacidad' => 2, 'estado' => 'libre'],
        ];

        $mesas = [];
        foreach ($mesasData as $m) {
            $mesas[$m['numero']] = Mesa::create($m);
        }

        // Categorías con áreas de preparación diferenciadas
        $catEntradas = Categoria::create([
            'nombre' => 'Entradas y Fríos',
            'area_preparacion' => 'cocina',
            'activo' => true,
        ]);

        $catFondos = Categoria::create([
            'nombre' => 'Fondos Criollos',
            'area_preparacion' => 'cocina',
            'activo' => true,
        ]);

        $catParrillas = Categoria::create([
            'nombre' => 'Brasas y Parrillas',
            'area_preparacion' => 'cocina',
            'activo' => true,
        ]);

        $catBar = Categoria::create([
            'nombre' => 'Coctelería y Jugos',
            'area_preparacion' => 'bar',
            'activo' => true,
        ]);

        $catEmbotelladas = Categoria::create([
            'nombre' => 'Bebidas Embotelladas',
            'area_preparacion' => 'ninguna',
            'activo' => true,
        ]);

        // Productos (stock_actual = null para platos por receta futura; entero para control directo)
        $ceviche = Producto::create([
            'categoria_id' => $catEntradas->id,
            'nombre' => 'Ceviche Clásico',
            'descripcion' => 'Pesca del día marinada en limón sutil, cebolla roja, camote glaseado y choclo.',
            'sugerencias' => ['Poco ají', 'Sin cebolla', 'Sin culantro'],
            'precio' => 36.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $causa = Producto::create([
            'categoria_id' => $catEntradas->id,
            'nombre' => 'Causa Limeña de Pollo',
            'descripcion' => 'Masa de papa amarilla al ají amarillo rellena de pollo deshilachado y palta.',
            'precio' => 22.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $tequenos = Producto::create([
            'categoria_id' => $catEntradas->id,
            'nombre' => 'Tequeños de Lomo (6 und)',
            'descripcion' => 'Rellenos de lomo saltado y queso andino con salsa guacamole.',
            'precio' => 24.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $lomo = Producto::create([
            'categoria_id' => $catFondos->id,
            'nombre' => 'Lomo Saltado Fino',
            'descripcion' => 'Trozos de lomo fino salteados al wok con cebolla, tomate, papas nativas y arroz.',
            'sugerencias' => ['Término medio', 'Bien cocido', 'Sin cebolla', 'Jugoso'],
            'precio' => 42.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $ajiGallina = Producto::create([
            'categoria_id' => $catFondos->id,
            'nombre' => 'Ají de Gallina Tradicional',
            'descripcion' => 'Crema de ají amarillo y pecanas sobre papas amarillas con arroz con choclo.',
            'precio' => 32.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $arrozMariscos = Producto::create([
            'categoria_id' => $catFondos->id,
            'nombre' => 'Arroz con Mariscos',
            'descripcion' => 'Arroz cremoso al coral de camarón con langostinos, calamar y conchas.',
            'precio' => 39.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $bife = Producto::create([
            'categoria_id' => $catParrillas->id,
            'nombre' => 'Bife Angosto 350g',
            'descripcion' => 'Corte argentino a la parrilla acompañado de papas rústicas y ensalada fresca.',
            'sugerencias' => ['Término medio', 'Tres cuartos', 'Bien cocido'],
            'precio' => 56.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $anticuchos = Producto::create([
            'categoria_id' => $catParrillas->id,
            'nombre' => 'Anticuchos de Corazón',
            'descripcion' => 'Dos brochetas al carbón con papa dorada, choclo y ají carretillero.',
            'precio' => 29.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $piscoSour = Producto::create([
            'categoria_id' => $catBar->id,
            'nombre' => 'Pisco Sour Catedral',
            'descripcion' => 'Pisco quebranta, limón recién exprimido, jarabe de goma y amargo de angostura.',
            'precio' => 24.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $limonada = Producto::create([
            'categoria_id' => $catBar->id,
            'nombre' => 'Jarra de Chicha Morada 1L',
            'descripcion' => 'Maíz morado natural hervido con piña, membrillo, canela y clavo.',
            'precio' => 18.00,
            'stock_actual' => null,
            'disponible' => true,
        ]);

        $incaKola = Producto::create([
            'categoria_id' => $catEmbotelladas->id,
            'nombre' => 'Inca Kola Personal 500ml',
            'descripcion' => 'Botella helada normal o sin azúcar.',
            'precio' => 6.50,
            'stock_actual' => 36,
            'disponible' => true,
        ]);

        $agua = Producto::create([
            'categoria_id' => $catEmbotelladas->id,
            'nombre' => 'Agua Mineral San Mateo 600ml',
            'descripcion' => 'Con gas o sin gas.',
            'precio' => 5.50,
            'stock_actual' => 40,
            'disponible' => true,
        ]);

        $cerveza = Producto::create([
            'categoria_id' => $catEmbotelladas->id,
            'nombre' => 'Cerveza Cusqueña Dorada 330ml',
            'descripcion' => 'Botella personal bien fría.',
            'precio' => 12.00,
            'stock_actual' => 24,
            'disponible' => true,
        ]);

        $ahoraPeru = now('America/Lima');
        $hoyPeru = $ahoraPeru->toDateString();
        $ayerPeru = $ahoraPeru->copy()->subDay()->toDateString();

        // Comanda 1: Día anterior (convertida a Factura) para probar el filtro por día
        $cmd1 = Comanda::create([
            'codigo' => 'CMD-0001',
            'fecha' => $ayerPeru,
            'hora' => '20:15:00',
            'mesa_id' => $mesas['Mesa 4']->id,
            'mozo_id' => $mozo1->id,
            'tipo' => 'salon',
            'estado' => 'pagada',
            'tipo_comprobante' => 'factura',
            'numero_comprobante' => 'F001-000001',
            'cliente_documento' => '20601234567',
            'cliente_nombre' => 'Inversiones Gastronómicas SAC',
            'subtotal' => 98.00,
            'descuento' => 0.00,
            'total' => 98.00,
            'observaciones' => 'Cena corporativa día anterior.',
            'cerrada_at' => $ahoraPeru->copy()->subDay()->setTime(21, 10),
        ]);
        $cmd1->detalles()->createMany([
            [
                'producto_id' => $bife->id,
                'cantidad' => 1,
                'precio_unitario' => 56.00,
                'subtotal' => 56.00,
                'estado_cocina' => 'entregado',
                'nota_cocina' => 'Término tres cuartos',
            ],
            [
                'producto_id' => $lomo->id,
                'cantidad' => 1,
                'precio_unitario' => 42.00,
                'subtotal' => 42.00,
                'estado_cocina' => 'entregado',
                'nota_cocina' => null,
            ],
        ]);
        $cmd1->recalcularTotales();

        // Comanda 2: Pagada hoy como Boleta
        $cmd2 = Comanda::create([
            'codigo' => 'CMD-0002',
            'fecha' => $hoyPeru,
            'hora' => $ahoraPeru->copy()->subMinutes(55)->format('H:i:s'),
            'mesa_id' => $mesas['Mesa 2']->id,
            'mozo_id' => $mozo1->id,
            'tipo' => 'salon',
            'estado' => 'pagada',
            'tipo_comprobante' => 'boleta',
            'numero_comprobante' => 'B001-000001',
            'cliente_documento' => '45881122',
            'cliente_nombre' => ' Andrea Quispe',
            'subtotal' => 68.00,
            'descuento' => 0.00,
            'total' => 68.00,
            'observaciones' => 'Cliente solicitó boleta electrónica.',
            'cerrada_at' => $ahoraPeru->copy()->subMinutes(30),
        ]);
        $cmd2->detalles()->createMany([
            [
                'producto_id' => $ajiGallina->id,
                'cantidad' => 1,
                'precio_unitario' => 32.00,
                'subtotal' => 32.00,
                'estado_cocina' => 'entregado',
                'nota_cocina' => null,
            ],
            [
                'producto_id' => $ceviche->id,
                'cantidad' => 1,
                'precio_unitario' => 36.00,
                'subtotal' => 36.00,
                'estado_cocina' => 'entregado',
                'nota_cocina' => 'Picante medio',
            ],
        ]);
        $cmd2->recalcularTotales();

        // Comanda 3: Pre-cuenta activa hoy en Mesa 1 (en preparación + platos iniciales y agregados después)
        $cmd3 = Comanda::create([
            'codigo' => 'CMD-0003',
            'fecha' => $hoyPeru,
            'hora' => $ahoraPeru->copy()->subMinutes(18)->format('H:i:s'),
            'mesa_id' => $mesas['Mesa 1']->id,
            'mozo_id' => $mozo1->id,
            'tipo' => 'salon',
            'estado' => 'en_preparacion',
            'tipo_comprobante' => 'precuenta',
            'subtotal' => 0,
            'descuento' => 0,
            'total' => 0,
            'observaciones' => 'Mesa junto a la ventana.',
        ]);
        $cmd3->detalles()->createMany([
            [
                'producto_id' => $ceviche->id,
                'cantidad' => 1,
                'precio_unitario' => $ceviche->precio,
                'subtotal' => 36.00,
                'estado_cocina' => 'pendiente',
                'nota_cocina' => 'Sin culantro, poco ají',
                'es_adicional' => false,
                'ronda' => 1,
            ],
            [
                'producto_id' => $lomo->id,
                'cantidad' => 1,
                'precio_unitario' => $lomo->precio,
                'subtotal' => 42.00,
                'estado_cocina' => 'pendiente',
                'nota_cocina' => 'Término medio, sin cebolla',
                'es_adicional' => false,
                'ronda' => 1,
            ],
            [
                'producto_id' => $piscoSour->id,
                'cantidad' => 2,
                'precio_unitario' => $piscoSour->precio,
                'subtotal' => 48.00,
                'estado_cocina' => 'pendiente',
                'nota_cocina' => null,
                'es_adicional' => true,
                'ronda' => 2,
            ],
            [
                'producto_id' => $incaKola->id,
                'cantidad' => 1,
                'precio_unitario' => $incaKola->precio,
                'subtotal' => 6.50,
                'estado_cocina' => 'listo',
                'nota_cocina' => 'Helada sin azúcar',
                'es_adicional' => true,
                'ronda' => 2,
            ],
        ]);
        $cmd3->recalcularTotales();

        // Comanda 4: Pre-cuenta ya entregada hoy en Mesa 3 (lista para elegir Boleta/Factura y cobrar)
        $cmd4 = Comanda::create([
            'codigo' => 'CMD-0004',
            'fecha' => $hoyPeru,
            'hora' => $ahoraPeru->copy()->subMinutes(10)->format('H:i:s'),
            'mesa_id' => $mesas['Mesa 3']->id,
            'mozo_id' => $mozo1->id,
            'tipo' => 'salon',
            'estado' => 'entregada',
            'tipo_comprobante' => 'precuenta',
            'subtotal' => 0,
            'descuento' => 5.00,
            'total' => 0,
            'observaciones' => 'Cortesía S/ 5.00 cliente frecuente.',
        ]);
        $cmd4->detalles()->createMany([
            [
                'producto_id' => $anticuchos->id,
                'cantidad' => 1,
                'precio_unitario' => $anticuchos->precio,
                'subtotal' => 29.00,
                'estado_cocina' => 'entregado',
                'nota_cocina' => 'Bien cocido',
                'es_adicional' => false,
                'ronda' => 1,
            ],
            [
                'producto_id' => $limonada->id,
                'cantidad' => 1,
                'precio_unitario' => $limonada->precio,
                'subtotal' => 18.00,
                'estado_cocina' => 'entregado',
                'nota_cocina' => 'Con poco hielo',
                'es_adicional' => false,
                'ronda' => 1,
            ],
        ]);
        $cmd4->recalcularTotales();
    }
}
