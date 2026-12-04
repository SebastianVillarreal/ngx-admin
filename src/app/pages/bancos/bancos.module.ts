import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NbAlertModule, NbButtonModule, NbCardModule, NbInputModule, NbTabsetModule } from '@nebular/theme';

import { ThemeModule } from '../../@theme/theme.module';
import { ConciliacionComponent } from './conciliacion.component';
import { TablaDatosComponent } from '../../@theme/components/tabla-datos/tabla-datos.component';
import { ConciliacionSpeiComponent } from './conciliacion-spei.component';
import { MovimientosBancariosComponent } from './movimientos-bancarios.component';

@NgModule({
  declarations: [ConciliacionComponent, ConciliacionSpeiComponent, MovimientosBancariosComponent],
  imports: [
    CommonModule,
    FormsModule,
    ThemeModule,
    TablaDatosComponent,
    NbAlertModule,
    NbButtonModule,
    NbCardModule,
    NbInputModule,
    NbTabsetModule,
    RouterModule.forChild([
      { path: 'conciliacion', component: ConciliacionComponent },
      { path: 'conciliacion-spei', component: ConciliacionSpeiComponent },
      { path: 'movimientos-bancarios', component: MovimientosBancariosComponent },
      { path: '', redirectTo: 'conciliacion', pathMatch: 'full' },
    ]),
  ],
})
export class BancosModule {}
