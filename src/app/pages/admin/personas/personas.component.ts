import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, TemplateRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NbButtonModule, NbCardModule, NbDialogRef, NbDialogService, NbIconModule, NbInputModule, NbSelectModule, NbTagModule } from '@nebular/theme';
import { forkJoin } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { ColumnaTabla, TablaDatosComponent } from '../../../@theme/components/tabla-datos/tabla-datos.component';
import { Persona, PersonasService } from './personas.service';

type PersonaFila = Persona & { Estado: string };
const requiredText = [Validators.required, Validators.pattern(/\S/)];

@Component({
  standalone: true,
  selector: 'ngx-personas',
  imports: [
    CommonModule, TablaDatosComponent, ReactiveFormsModule, NbButtonModule, NbCardModule,
    NbIconModule, NbInputModule, NbSelectModule, NbTagModule,
  ],
  templateUrl: './personas.component.html',
  styleUrls: ['./personas.component.scss'],
})
export class PersonasComponent implements OnInit, OnDestroy {
  readonly fields = [
    { key: 'Nombre', label: 'Nombre' }, { key: 'ApPaterno', label: 'Apellido paterno' },
    { key: 'ApMaterno', label: 'Apellido materno' }, { key: 'NombreUsuario', label: 'Nombre de usuario' },
  ];
  readonly form = this.fb.nonNullable.group({
    Nombre: ['', requiredText], ApPaterno: ['', requiredText], ApMaterno: ['', requiredText],
    NombreUsuario: ['', requiredText], Perfil: [0, Validators.min(1)],
    Porcentaje: [0, [Validators.required, Validators.min(0), Validators.max(100), Validators.pattern(/^\d+$/)]],
  });
  readonly columns: ColumnaTabla<PersonaFila>[] = [
    { key: 'Nombre', label: 'Nombre' },
    { key: 'NombreUsuario', label: 'Usuario' },
    { key: 'NombreSede', label: 'Sucursal' },
    { key: 'PerfilDescripcion', label: 'Perfil' },
    { key: 'Estado', label: 'Estatus' },
  ];
  perfiles: { Id: number; Nombre: string }[] = [];
  items: PersonaFila[] = [];
  id = 0;
  loading = false;
  submitting = false;
  editingPersonaLoading = false;
  readonly updatingEstatusIds = new Set<number>();
  private refreshPending = false;
  statusError = '';
  loadError = '';
  error = '';
  message = '';
  get formBusy(): boolean {
    return this.editingPersonaLoading || this.submitting;
  }

  private statusDialog?: NbDialogRef<Persona>;

  constructor(private fb: FormBuilder, private service: PersonasService, private dialogs: NbDialogService) {}

  ngOnDestroy() {
    this.statusDialog?.close();
  }

  ngOnInit() { this.load(); }

  load() {
    if (this.loading) return;
    // Evita que una consulta devuelva estatus anteriores a los cambios pendientes.
    if (this.updatingEstatusIds.size || this.submitting) {
      this.refreshPending = true;
      return;
    }
    this.refreshPending = false;
    this.statusDialog?.close();
    this.loading = true;
    this.loadError = '';
    forkJoin([this.service.personas(), this.service.perfiles()]).subscribe({
      next: ([items, perfiles]) => {
        this.items = items.map(p => ({ ...p, Estado: +p.Activo === 1 ? 'Activo' : 'Inactivo' }));
        this.perfiles = perfiles;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.loadError = 'No se pudieron cargar las personas o los perfiles.';
      },
    });
  }

  suggest() {
    const { Nombre, ApPaterno } = this.form.getRawValue();
    if (!this.id && !this.form.controls.NombreUsuario.dirty) {
      this.form.controls.NombreUsuario.setValue(Nombre.trim() && ApPaterno.trim()
        ? (Nombre.trim()[0] + ApPaterno.trim()).toLowerCase() : '');
    }
  }

  reset() {
    this.id = 0;
    this.form.reset();
    this.error = this.message = '';
  }

  edit(row: Persona, card: HTMLElement) {
    if (this.formBusy || this.loading || this.loadError) return;
    this.editingPersonaLoading = true;
    card.scrollIntoView({ block: 'start' });
    this.error = this.message = '';
    this.service.detalle(row.IdUsuario).pipe(
      finalize(() => this.editingPersonaLoading = false),
    ).subscribe({
      next: p => {
        this.id = row.IdUsuario;
        this.form.reset({
          Nombre: p.Nombre ?? '', ApPaterno: p.ApPaterno ?? '', ApMaterno: p.ApMaterno ?? '',
          NombreUsuario: p.NombreUsuario ?? '', Perfil: +p.Perfil || +row.Perfil || 0,
          Porcentaje: p.Porcentaje ?? 0,
        });
      },
      error: () => { this.error = 'No se pudo consultar la persona. Intenta editar de nuevo.'; },
    });
  }

  save() {
    if (this.formBusy || this.loading || this.loadError) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const data = this.form.getRawValue();
    if (!this.perfiles.some(p => +p.Id === data.Perfil)) {
      this.form.controls.Perfil.setErrors({ unavailable: true });
      return;
    }
    this.submitting = true;
    this.error = this.message = '';
    this.service.guardar(this.id, {
      ...data, Nombre: data.Nombre.trim(), ApPaterno: data.ApPaterno.trim(),
      ApMaterno: data.ApMaterno.trim(), NombreUsuario: data.NombreUsuario.trim(),
    }).pipe(
      finalize(() => {
        this.submitting = false;
        if (this.refreshPending) this.load();
      }),
    ).subscribe({
      next: () => {
        this.reset();
        this.message = 'Persona guardada.';
        this.refreshPending = true;
      },
      error: () => { this.error = 'No se pudo guardar la persona.'; },
    });
  }

  requestStatus(row: Persona, template: TemplateRef<Persona>) {
    if (this.statusDialog || this.loading || this.loadError || this.updatingEstatusIds.has(row.IdUsuario)) return;
    this.statusDialog = this.dialogs.open(template, { context: row, closeOnBackdropClick: false });
    this.statusDialog.onClose.subscribe(confirmed => {
      this.statusDialog = undefined;
      if (confirmed === true) this.updateStatus(row);
    });
  }

  private updateStatus(row: Persona) {
    const id = row.IdUsuario;
    const active = +row.Activo === 1;
    const nextStatus = active ? 0 : 1;
    this.updatingEstatusIds.add(id);
    this.statusError = '';
    this.service.estado(id, nextStatus).pipe(
      finalize(() => {
        this.updatingEstatusIds.delete(id);
        if (this.refreshPending) this.load();
      }),
    ).subscribe({
      next: () => {
        this.items = this.items.map(item => item.IdUsuario === id
          ? { ...item, Activo: nextStatus, Estado: active ? 'Inactivo' : 'Activo' }
          : item);
      },
      error: () => { this.statusError = 'No se pudo cambiar el estatus de ' + row.NombreUsuario + '.'; },
    });
  }
}
