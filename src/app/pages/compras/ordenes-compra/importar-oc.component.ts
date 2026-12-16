import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';

import { OrdenesCompraService } from './ordenes-compra.service';

@Component({
  selector: 'ngx-importar-oc',
  templateUrl: './importar-oc.component.html',
  styleUrls: ['./ordenes-compra.component.scss'],
})
export class ImportarOcComponent {
  readonly form = new FormGroup({
    archivo: new FormControl<File | null>(null, Validators.required),
  });
  importando = false;
  error = '';
  insertadas?: number;

  constructor(private readonly ordenes: OrdenesCompraService) {}

  elegirArchivo(input: HTMLInputElement): void {
    this.form.controls.archivo.setValue(input.files?.[0] ?? null);
    this.form.controls.archivo.markAsTouched();
    this.error = '';
    this.insertadas = undefined;
  }

  importar(input: HTMLInputElement): void {
    if (this.importando) {
      return;
    }
    this.form.markAllAsTouched();
    this.error = '';
    this.insertadas = undefined;
    const archivo = this.form.controls.archivo.value;
    if (!archivo) {
      return;
    }
    if (!archivo.size || !/\.(xlsx|xlsm)$/i.test(archivo.name)) {
      this.error = 'Selecciona un archivo .xlsx o .xlsm con datos.';
      return;
    }

    this.importando = true;
    this.ordenes.importar(archivo).pipe(
      finalize(() => { this.importando = false; }),
    ).subscribe({
      next: (cantidad) => {
        this.insertadas = cantidad;
        this.form.reset();
        input.value = '';
      },
      error: (error) => {
        this.error = error?.error?.message || error?.message || 'No se pudo importar el archivo.';
      },
    });
  }
}
