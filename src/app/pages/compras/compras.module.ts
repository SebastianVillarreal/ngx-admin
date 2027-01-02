import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  NbActionsModule,
  NbAlertModule,
  NbAutocompleteModule,
  NbButtonModule,
  NbCardModule,
  NbCheckboxModule,
  NbDialogModule,
  NbIconModule,
  NbInputModule,
  NbRouteTabsetModule,
  NbSelectModule,
  NbSpinnerModule,
} from '@nebular/theme';

import { ThemeModule } from '../../@theme/theme.module';
import { ComprasRoutingModule } from './compras-routing.module';
import { ComprasComponent } from './compras.component';
import { ArticulosComponent } from './articulos/articulos.component';
import { EditarArticuloComponent } from './articulos/editar-articulo.component';
import { CambiosPrecioComponent } from './articulos/cambios-precio.component';
import { NuevoArticuloComponent } from './articulos/nuevo-articulo.component';
import { CotizacionesComponent } from './cotizaciones/cotizaciones.component';
import { CotizacionRenglonesComponent } from './cotizaciones/cotizacion-renglones.component';
import { CotizacionesListaComponent } from './cotizaciones/cotizaciones-lista.component';
import { CotizacionesPedidoSugeridoComponent } from './cotizaciones/cotizaciones-pedido-sugerido.component';
import { CotizacionesSinFinalizarComponent } from './cotizaciones/cotizaciones-sin-finalizar.component';
import { ListaPreciosDetalleComponent } from './proveedores/lista-precios-detalle.component';
import { ProveedoresComponent } from './proveedores/proveedores.component';
import { ProveedoresListasPreciosComponent } from './proveedores/listas-precios.component';
import { MargenesFamiliasComponent } from './margenes-familias/margenes-familias.component';
import { PreciosProgramadosComponent } from './precios-programados/precios-programados.component';
import { IepsEspecialComponent } from './ieps-especial/ieps-especial.component';
import { IepsEspecialCrudComponent } from './ieps-especial/tabs/ieps-especial-crud.component';
import { IepsEspecialReporteComponent } from './ieps-especial/tabs/ieps-especial-reporte.component';
import { TablaDatosComponent } from '../../@theme/components/tabla-datos/tabla-datos.component';
import { FondosComponent } from './fondos/fondos.component';
import { FondosComercialesComponent } from './fondos/fondos-comerciales.component';
import { FoliosFondoComponent } from './fondos/folios-fondo.component';
import { ImportarOcComponent } from './ordenes-compra/importar-oc.component';
import { MonitoreoEntradasComponent } from './ordenes-compra/monitoreo-entradas.component';
import { CosteoComponent } from './costeo/costeo.component';
import { FacturasProveedorComponent } from './ordenes-compra/facturas-proveedor.component';
import { NotaDeCargoComponent } from './fondos/nota-de-cargo.component';

@NgModule({
  imports: [
    CommonModule,
    ThemeModule,
    TablaDatosComponent,
    ComprasRoutingModule,
    NbCardModule,
    NbInputModule,
    NbButtonModule,
    NbCheckboxModule,
    NbSelectModule,
    NbIconModule,
    NbAlertModule,
    NbSpinnerModule,
    NbRouteTabsetModule,
    NbActionsModule,
    NbAutocompleteModule,
    FormsModule,
    ReactiveFormsModule,
    NbDialogModule.forChild(),
  ],
  declarations: [
    ComprasComponent,
    EditarArticuloComponent,
    ArticulosComponent,
    CambiosPrecioComponent,
    NuevoArticuloComponent,
    CotizacionesComponent,
    CotizacionesListaComponent,
    CotizacionRenglonesComponent,
    CotizacionesPedidoSugeridoComponent,
    CotizacionesSinFinalizarComponent,
    ListaPreciosDetalleComponent,
    ProveedoresComponent,
    ProveedoresListasPreciosComponent,
    MargenesFamiliasComponent,
    PreciosProgramadosComponent,
    IepsEspecialComponent,
    IepsEspecialCrudComponent,
    IepsEspecialReporteComponent,
    FondosComponent,
    FondosComercialesComponent,
    NotaDeCargoComponent,
    FoliosFondoComponent,
    ImportarOcComponent,
    MonitoreoEntradasComponent,
    CosteoComponent,
    FacturasProveedorComponent,
  ],
})
export class ComprasModule { }
