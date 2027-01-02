import { NbMenuItem } from '@nebular/theme';

export const MENU_ITEMS: NbMenuItem[] = [
  {
    title: 'Inicio',
    icon: 'home-outline',
    link: '/pages/home',
    home: true,
  },
  {
    title: 'Administración',
    icon: 'people-outline',
    children: [
      { title: 'Personas', link: '/pages/admin/personas' },
    ],
  },
  {
    title: 'Catalogos',
    icon: 'grid-outline',
    children: [
      {
        title: 'Familias',
        link: '/pages/catalogos/familias',
      },
      {
        title: 'Departamentos',
        link: '/pages/catalogos/departamentos',
      },
      {
        title: 'Medicos',
        link: '/pages/catalogos/medicos',
      },
      {
        title: 'Sucursales',
        link: '/pages/sistemas/solicitud-de-etiquetas',
      },
    ],
  },
  {
    title: 'Compras',
    icon: 'shopping-bag-outline',
    children: [
      {
        title: 'Fondos',
        children: [
          { title: 'Fondos por comprador', link: '/pages/compras/fondos' },
          { title: 'Fondos comerciales', link: '/pages/compras/fondos/comerciales' },
          { title: 'Nota de cargo', link: '/pages/compras/fondos/nota-de-cargo' },
          { title: 'Cargo a fondos', link: '/pages/compras/fondos/cargo-fondo' },
          { title: 'Bitácora de cargos a fondos', link: '/pages/compras/fondos/bitacora-cargo-fondos' },
          { title: 'Bitácora Sell Out', link: '/pages/compras/fondos/bitacora-sell-out' },
        ],
      },
      {
        title: 'Articulos',
        link: '/pages/compras/articulos',
        children: [
          {
            title: 'Lista',
            link: '/pages/compras/articulos',
          },
          {
            title: 'Cambios de precio',
            link: '/pages/compras/articulos/cambios-precio',
          },
        ],
      },
      { title: 'Costeo', link: '/pages/compras/costeo' },
      {
        title: 'Órdenes de compra',
        children: [
          { title: 'Importar órdenes', link: '/pages/compras/importar-oc' },
          { title: 'Monitoreo de entradas', link: '/pages/compras/monitoreo-entradas' },
          { title: 'Facturas de proveedor', link: '/pages/compras/facturas-proveedor' },
        ],
      },
      {
        title: 'Cotizaciones',
        link: '/pages/compras/cotizaciones',
        children: [
          {
            title: 'Nueva cotizacion',
            link: '/pages/compras/cotizaciones',
          },
          {
            title: 'Lista de cotizaciones',
            link: '/pages/compras/cotizaciones/lista',
          },
          {
            title: 'Pedido sugerido',
            link: '/pages/compras/cotizaciones/pedido-sugerido',
          },
          {
            title: 'Sin finalizar',
            link: '/pages/compras/cotizaciones/sin-finalizar',
          },
        ],
      },
      {
        title: 'Proveedores',
        link: '/pages/compras/proveedores',
        children: [
          {
            title: 'Catalogo',
            link: '/pages/compras/proveedores',
          },
          {
            title: 'Listas de precios',
            link: '/pages/compras/proveedores/listas-precios',
          },
        ],
      },
      {
        title: 'Margenes familias',
        link: '/pages/compras/margenes-familias',
      },
      {
        title: 'Precios programados',
        link: '/pages/compras/precios-programados',
      },
      {
        title: 'Ieps Especial',
        link: '/pages/compras/ieps-especial',
        children: [
          {
            title: 'CRUD',
            link: '/pages/compras/ieps-especial/crud',
          },
          {
            title: 'Reporte',
            link: '/pages/compras/ieps-especial/reporte',
          },
        ],
      },
    ],
  },
  {
    title: 'Bancos',
    icon: 'credit-card-outline',
    children: [
      {
        title: 'Conciliación fichas vs. bancos',
        link: '/pages/bancos/conciliacion',
      },
      {
        title: 'Conciliación SPEI',
        link: '/pages/bancos/conciliacion-spei',
      },
      {
        title: 'Movimientos bancarios',
        link: '/pages/bancos/movimientos-bancarios',
      },
    ],
  },
  {
    title: 'Recibo',
    icon: 'file-text-outline',
    children: [
      {
        title: 'Libro diario',
        link: '/pages/recibo/libro-diario',
      },
    ],
  },
  {
    title: 'Sistemas',
    icon: 'monitor-outline',
    children: [
      {
        title: 'Entradas',
        link: '/pages/sistemas/entradas',
      },
      {
        title: 'Ofertas',
        link: '/pages/sistemas/ofertas',
        children: [
          {
            title: 'Ofertas regulares',
            link: '/pages/sistemas/ofertas',
          },
          {
            title: 'Ofertas porcentaje',
            link: '/pages/sistemas/ofertas-porcentaje',
          },
          {
            title: 'Reporte ofertas',
            link: '/pages/sistemas/ofertas/reporte',
          },
        ],
      },
      {
        title: 'Solicitud de etiquetas',
        link: '/pages/sistemas/solicitud-de-etiquetas',
        children: [
          {
            title: 'Formulario de insercion',
            link: '/pages/sistemas/solicitud-de-etiquetas',
          },
          {
            title: 'Lista de solicitudes',
            link: '/pages/sistemas/solicitud-de-etiquetas/lista',
          },
        ],
      },
      {
        title: 'Depto Basculas',
        link: '/pages/sistemas/depto-basculas',
      },
    ],
  },
  {
    title: 'Cuentas por pagar',
    icon: 'credit-card-outline',
    children: [
      {
        title: 'Facturas',
        children: [
          {
            title: 'Remision a factura',
            link: '/pages/cuentas-por-pagar/facturas/remision-a-factura',
          },
        ],
      },
      {
        title: 'Pagos',
        children: [
          {
            title: 'Pagos Spei',
            link: '/pages/cuentas-por-pagar/pagos-spei',
          },
          {
            title: 'Historico pagos',
            link: '/pages/cuentas-por-pagar/pagos/historico-pagos',
          },
          {
            title: 'Verificador de pagos',
            link: '/pages/cuentas-por-pagar/pagos/verificador-pagos',
          },
          {
            title: 'Reportes',
            link: '/pages/cuentas-por-pagar/pagos/reportes/resumen-pagos',
            children: [
              {
                title: 'Resumen pagos',
                link: '/pages/cuentas-por-pagar/pagos/reportes/resumen-pagos',
              },
            ],
          },
        ],
      },
      {
        title: 'Notas de cargo',
        children: [
          {
            title: 'Insertar',
            link: '/pages/cuentas-por-pagar/notas-de-cargo/insertar',
          },
          {
            title: 'Lista',
            link: '/pages/cuentas-por-pagar/notas-de-cargo/lista',
          },
        ],
      },
    ],
  },
  {
    title: 'Cuentas por cobrar',
    icon: 'people-outline',
    children: [
      {
        title: 'Clientes',
        link: '/pages/cuentas-por-cobrar/clientes',
      },
      {
        title: 'Separados',
        link: '/pages/cuentas-por-cobrar/separados/existencias',
        children: [
          {
            title: 'Existencias',
            link: '/pages/cuentas-por-cobrar/separados/existencias',
          },
        ],
      },
      {
        title: 'Creditos',
        link: '/pages/cuentas-por-cobrar/creditos',
        children: [
          {
            title: 'Listado',
            link: '/pages/cuentas-por-cobrar/creditos',
          },
          {
            title: 'Folios pagos',
            link: '/pages/cuentas-por-cobrar/creditos/folios-pagos',
          },
          {
            title: 'Corte abonos',
            link: '/pages/cuentas-por-cobrar/creditos/corte-abonos',
          },
          {
            title: 'Historico',
            link: '/pages/cuentas-por-cobrar/creditos/historico',
          },
        ],
      },
      {
        title: 'Reportes',
        link: '/pages/cuentas-por-cobrar/reportes/estado-cuenta',
        children: [
          {
            title: 'Estado cuenta',
            link: '/pages/cuentas-por-cobrar/reportes/estado-cuenta',
          },
          {
            title: 'Estado cuenta periodo',
            link: '/pages/cuentas-por-cobrar/reportes/estado-cuenta-periodo',
          },
        ],
      },
    ],
  },
  {
    title: 'Inventarios',
    icon: 'archive-outline',
    children: [
      {
        title: 'Movimientos',
        link: '/pages/inventarios/movimientos',
        children: [
          {
            title: 'Registrar',
            link: '/pages/inventarios/movimientos',
          },
          {
            title: 'Editar y autorizar',
            link: '/pages/inventarios/movimientos/editar-autorizar',
          },
        ],
      },
      {
        title: 'Traspasos',
        link: '/pages/inventarios/traspasos',
        children: [
          {
            title: 'Crear traspaso',
            link: '/pages/inventarios/traspasos',
          },
          {
            title: 'Recibir traspasos',
            link: '/pages/inventarios/recibir-traspasos',
          },
          {
            title: 'Traspasos enviados',
            link: '/pages/inventarios/traspasos-enviados',
          },
          {
            title: 'En transito',
            link: '/pages/inventarios/traspasos-en-transito',
          },
          {
            title: 'Traspasos con diferencia',
            link: '/pages/inventarios/traspasos-con-diferencia',
          },
        ],
      },
      {
        title: 'Verificador',
        link: '/pages/inventarios/verificador',
      },
      {
        title: 'Importar fisicos',
        link: '/pages/inventarios/importar-fisicos',
      },
      {
        title: 'Existencias',
        link: '/pages/inventarios/existencias',
        children: [
          {
            title: 'Existencias',
            link: '/pages/inventarios/existencias',
          },
          {
            title: 'Existencias Filtros',
            link: '/pages/inventarios/existencias/existencias-filtros',
          },
          {
            title: 'Existencias negativas',
            link: '/pages/inventarios/existencias/existencias-negativas',
          },
        ],
      },
      {
        title: 'Reportes',
        link: '/pages/inventarios/reportes/historico',
        children: [
          {
            title: 'Historico',
            link: '/pages/inventarios/reportes/historico',
          },
          {
            title: 'Reporte Movimientos',
            link: '/pages/inventarios/reportes/reporte-movimientos',
          },
        ],
      },
    ],
  },
  {
    title: 'Recetas',
    icon: 'book-open-outline',
    children: [
      { title: 'Insumos', link: '/pages/recetas/insumos' },
    ],
  },
  {
    title: 'Punto Venta',
    icon: 'shopping-cart-outline',
    children: [
      {
        title: 'Aplicación',
        link: '/pages/punto-venta/aplicacion',
      },
      {
        title: 'Libro antibioticos',
        link: '/pages/punto-venta/libro-antibioticos',
      },
      {
        title: 'Codigos Kiosco',
        link: '/pages/punto-venta/codigos-kiosco',
      },
      {
        title: 'Reportes',
        link: '/pages/punto-venta/reportes/tickets',
        children: [
          {
            title: 'Tickets',
            link: '/pages/punto-venta/reportes/tickets',
          },
          {
            title: 'Devoluciones pagadas',
            link: '/pages/punto-venta/reportes/devoluciones-pagadas',
          },
          {
            title: 'Poliza de ingresos',
            link: '/pages/punto-venta/reportes/poliza-ingresos',
          },
          {
            title: 'Operaciones Cashback',
            link: '/pages/punto-venta/reportes/operaciones-cashback',
          },
        ],
      },
    ],
  },
];
