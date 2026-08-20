// src/app/features/admin/pages/usuarios/admin-usuarios.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { RouterModule }    from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment }     from '../../../../../../environments/environment';
import Swal                from 'sweetalert2';

interface User {
  id:         string;
  first_name: string;
  last_name:  string;
  email:      string;
  phone?:     string;
  city?:      string;
  status_id:  number;
  active:     boolean;
  last_login_at?: string;
  created_at: string;
  role?:      { id: number; name: string };
  status?:    { name: string };
  _count?: {
    pets:          number;
    subscriptions: number;
  };
}

@Component({
  selector:    'app-admin-usuarios',
  standalone:  true,
  imports:     [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  templateUrl: './admin-usuarios.html',
  styleUrl:    './admin-usuarios.scss',
})
export class AdminUsuarios implements OnInit {

  private http = inject(HttpClient);
  private fb   = inject(FormBuilder);
  private BASE = `${environment.apiUrl}/api/v1`;

  users       = signal<User[]>([]);
  loading     = signal(true);
  total       = signal(0);
  currentPage = signal(1);
  totalPages  = signal(1);

  // Filtros
  filterStatus = signal<number | ''>('');
  filterRole   = signal('');
  filterSearch = signal('');

  // Panel detalle
  selectedUser = signal<User | null>(null);

  // Modal crear/editar
  modalOpen = signal(false);
  modalMode = signal<'create' | 'edit'>('create');
  saving    = signal(false);
  serverErr = signal<string | null>(null);
  form!:     FormGroup;

  readonly statusOptions = [
    { id: 1, label: 'Activo',      class: 'status--active'    },
    { id: 2, label: 'Inactivo',    class: 'status--inactive'  },
    { id: 3, label: 'Suspendido',  class: 'status--suspended' },
    { id: 4, label: 'Verificando', class: 'status--pending'   },
  ];

  readonly roleOptions = [
    { value: 'owner',       label: 'Cliente'       },
    { value: 'admin',       label: 'Administrador' },
    { value: 'super_admin', label: 'Super Admin'   },
    { value: 'staff',       label: 'Staff'         },
  ];

  ngOnInit(): void {
    this.buildForm();
    this.loadUsers();
  }

  private buildForm(): void {
    this.form = this.fb.group({
      first_name: ['', Validators.required],
      last_name:  ['', Validators.required],
      email:      ['', [Validators.required, Validators.email]],
      phone:      [''],
      city:       [''],
      role_name:  ['owner', Validators.required],
      status_id:  [1,       Validators.required],
      password:   [''],
    });
  }

  loadUsers(): void {
    this.loading.set(true);
    let params = new HttpParams()
      .set('page',  this.currentPage())
      .set('limit', 20);

    if (this.filterStatus() !== '') params = params.set('status_id', String(this.filterStatus()));
    if (this.filterRole())          params = params.set('role',      this.filterRole());
    if (this.filterSearch())        params = params.set('search',    this.filterSearch());

    this.http.get<any>(`${this.BASE}/admin/users`, { params }).subscribe({
      next: res => {
        this.users.set(res.data);
        this.total.set(res.total);
        this.totalPages.set(res.pages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  applyFilters(): void { this.currentPage.set(1); this.loadUsers(); }
  clearFilters(): void {
    this.filterStatus.set('');
    this.filterRole.set('');
    this.filterSearch.set('');
    this.currentPage.set(1);
    this.loadUsers();
  }

  prevPage(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update(p => p - 1);
    this.loadUsers();
  }

  nextPage(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update(p => p + 1);
    this.loadUsers();
  }

  /* ── Abrir modal crear ── */
  openCreate(): void {
    this.modalMode.set('create');
    this.form.reset({ role_name: 'owner', status_id: 1 });
    this.form.get('password')?.setValidators([Validators.required, Validators.minLength(8)]);
    this.form.get('password')?.updateValueAndValidity();
    this.serverErr.set(null);
    this.modalOpen.set(true);
  }

  /* ── Abrir modal editar ── */
  openEdit(user: User): void {
    this.modalMode.set('edit');
    this.form.patchValue({
      first_name: user.first_name,
      last_name:  user.last_name,
      email:      user.email,
      phone:      user.phone || '',
      city:       user.city  || '',
      role_name:  user.role?.name || 'owner',
      status_id:  user.status_id,
      password:   '',
    });
    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();
    this.serverErr.set(null);
    this.selectedUser.set(user);
    this.modalOpen.set(true);
  }

  closeModal(): void { this.modalOpen.set(false); }

  /* ── Guardar ── */
  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving.set(true);
    this.serverErr.set(null);

    const body = { ...this.form.value };
    if (!body.password) delete body.password;

    const request = this.modalMode() === 'create'
      ? this.http.post<any>(`${this.BASE}/admin/users`, body)
      : this.http.patch<any>(`${this.BASE}/admin/users/${this.selectedUser()!.id}`, body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.loadUsers();
        Swal.fire({
          title:             this.modalMode() === 'create' ? '✅ Usuario creado' : '✅ Usuario actualizado',
          icon:              'success',
          timer:             2000,
          timerProgressBar:  true,
          showConfirmButton: false,
        });
      },
      error: err => {
        this.saving.set(false);
        this.serverErr.set(err?.error?.message || 'Error al guardar usuario');
      },
    });
  }

  /* ── Cambiar estado rápido ── */
  async changeStatus(user: User, statusId: number): Promise<void> {
    const statusLabel = this.statusOptions.find(s => s.id === statusId)?.label ?? '';

    const result = await Swal.fire({
      title:             `¿Cambiar estado a "${statusLabel}"?`,
      text:              `${user.first_name} ${user.last_name}`,
      icon:              'question',
      showCancelButton:  true,
      confirmButtonText: 'Sí, cambiar',
      cancelButtonText:  'Cancelar',
      confirmButtonColor:'#3B82F6',
    });

    if (!result.isConfirmed) return;

    this.http.patch<any>(`${this.BASE}/admin/users/${user.id}/status`, { status_id: statusId })
      .subscribe({
        next: () => this.loadUsers(),
        error: err => Swal.fire('Error', err?.error?.message || 'No se pudo cambiar el estado', 'error'),
      });
  }

  /* ── Eliminar ── */
  async deleteUser(user: User): Promise<void> {
    const result = await Swal.fire({
      title:             '¿Eliminar usuario?',
      html:              `<strong>${user.first_name} ${user.last_name}</strong><br><small>${user.email}</small><br><br>Esta acción es irreversible.`,
      icon:              'warning',
      showCancelButton:  true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText:  'Cancelar',
      confirmButtonColor:'#EF4444',
    });

    if (!result.isConfirmed) return;

    this.http.delete<any>(`${this.BASE}/admin/users/${user.id}`).subscribe({
      next: () => {
        this.selectedUser.set(null);
        this.loadUsers();
        Swal.fire({ title: 'Usuario eliminado', icon: 'success', timer: 2000, showConfirmButton: false });
      },
      error: err => Swal.fire('Error', err?.error?.message || 'No se pudo eliminar', 'error'),
    });
  }

  /* ── Helpers ── */
  getStatusLabel(statusId: number): string {
    return this.statusOptions.find(s => s.id === statusId)?.label ?? 'Desconocido';
  }

  getStatusClass(statusId: number): string {
    return this.statusOptions.find(s => s.id === statusId)?.class ?? '';
  }

  getRoleLabel(role?: string): string {
    return this.roleOptions.find(r => r.value === role)?.label ?? role ?? '';
  }

  getInitials(user: User): string {
    return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
  }

  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && c?.touched);
  }
}