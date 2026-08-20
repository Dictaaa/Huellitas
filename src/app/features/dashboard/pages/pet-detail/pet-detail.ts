// src/app/features/dashboard/pages/pet-detail/pet-detail.ts
// VERSION COMPLETA con historial médico + documentos

import {
  Component, OnInit, computed, inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { SubscriptionService } from '../../../../core/services/subscription.service';

type Tab = 'info' | 'medico' | 'documentos' | 'recordatorios';
const BASE = `${environment.apiUrl}/api/v1`;

@Component({
  selector: 'app-pet-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './pet-detail.html',
  styleUrl: './pet-detail.scss',
})
export class PetDetail implements OnInit {

  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private subService = inject(SubscriptionService);
  currentPlan = signal<any>(null);

  petId = signal<number>(0);
  pet = signal<any>(null);
  loading = signal(true);
  activeTab = signal<Tab>('info');

  /* ── Médico ── */
  records = signal<any[]>([]);
  vaccinations = signal<any[]>([]);
  alerts = signal<any[]>([]);
  weights = signal<any[]>([]);
  loadingMed = signal(false);

  recordModal = signal(false); savingRecord = signal(false); recordForm!: FormGroup;
  vaccModal = signal(false); savingVacc = signal(false); vaccForm!: FormGroup;
  alertModal = signal(false); savingAlert = signal(false); alertForm!: FormGroup;
  weightModal = signal(false); savingWeight = signal(false); weightForm!: FormGroup;

  /* ── Documentos ── */
  docs = signal<any[]>([]);
  loadingDocs = signal(false);
  uploadModal = signal(false);
  uploading = signal(false);
  uploadError = signal<string | null>(null);
  uploadForm!: FormGroup;
  uploadFileRef = signal<File | null>(null);
  uploadPreview = signal<string | null>(null);

  /* ── Recordatorios ── */
  reminders = signal<any[]>([]);
  loadingReminders = signal(false);
  reminderModal = signal(false);
  savingReminder = signal(false);
  reminderFilter = signal<'all' | 'pending' | 'done'>('all');
  reminderForm!: FormGroup;

  readonly recordTypes = ['Consulta general', 'Urgencia', 'Cirugía', 'Control', 'Vacunación', 'Otro'];
  readonly alertTypes = [
    { value: 'allergy', label: 'Alergia' },
    { value: 'condition', label: 'Condición' },
    { value: 'restriction', label: 'Restricción' },
    { value: 'medication', label: 'Medicamento' },
    { value: 'other', label: 'Otro' },
  ];
  readonly severities = [
    { value: 'low', label: '🟢 Baja' },
    { value: 'medium', label: '🟡 Media' },
    { value: 'high', label: '🟠 Alta' },
    { value: 'critical', label: '🔴 Crítica' },
  ];
  readonly docTypes = [
    { value: 'exam', label: 'Examen' },
    { value: 'xray', label: 'Radiografía' },
    { value: 'vaccination_card', label: 'Carnet de vacunas' },
    { value: 'surgery', label: 'Cirugía' },
    { value: 'prescription', label: 'Receta' },
    { value: 'certificate', label: 'Certificado' },
    { value: 'other', label: 'Otro' },
  ];
  readonly reminderTypes = [
    { value: 'vaccine', label: 'Vacuna', icon: '💉' },
    { value: 'deworming', label: 'Desparasitación', icon: '🪱' },
    { value: 'medication', label: 'Medicamento', icon: '💊' },
    { value: 'appointment', label: 'Cita vet.', icon: '🏥' },
    { value: 'birthday', label: 'Cumpleaños', icon: '🎂' },
    { value: 'checkup', label: 'Chequeo', icon: '🩺' },
    { value: 'other', label: 'Otro', icon: '🔔' },
  ];

  ngOnInit(): void {
    this.petId.set(Number(this.route.snapshot.paramMap.get('id')));
    this.loadPet();
    this.buildForms();
    this.loadPlan();  // ← agregar
  }

  private buildForms(): void {
    this.recordForm = this.fb.group({
      record_date: ['', Validators.required],
      record_type: ['Consulta general', Validators.required],
      chief_complaint: [''],
      diagnosis: [''],
      treatment: [''],
      notes: [''],
    });
    this.vaccForm = this.fb.group({
      vaccine_name: ['', Validators.required],
      applied_at: ['', Validators.required],
      next_due_at: [''],
      batch_number: [''],
      notes: [''],
    });
    this.alertForm = this.fb.group({
      alert_type: ['allergy', Validators.required],
      title: ['', Validators.required],
      description: [''],
      severity: ['medium', Validators.required],
      show_on_public_profile: [false],
    });
    this.weightForm = this.fb.group({
      weight: ['', [Validators.required, Validators.min(0.1)]],
      weight_unit: ['kg'],
      measured_at: ['', Validators.required],
      notes: [''],
    });
    this.uploadForm = this.fb.group({
      title: ['', Validators.required],
      document_type: ['other'],
      document_date: [''],
      notes: [''],
    });
    this.reminderForm = this.fb.group({
      reminder_type: ['vaccine', Validators.required],
      title: ['', Validators.required],
      description: [''],
      due_at: ['', Validators.required],
      recurrence: ['none'],
      notify_email: [true],
      notify_push: [true],
      notify_sms: [false],
      notify_days_before: [3],
    });
  }

  loadPet(): void {
    this.loading.set(true);
    this.http.get<any>(`${BASE}/pets/${this.petId()}`).subscribe({
      next: res => { this.pet.set(res.data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  setTab(tab: Tab): void {
    this.activeTab.set(tab);
    if (tab === 'medico') this.loadMedical();
    if (tab === 'documentos') this.loadDocuments();
    if (tab === 'recordatorios') this.loadReminders();
  }

  /* ── Médico ── */
  loadMedical(): void {
    this.loadingMed.set(true);
    const id = this.petId();
    Promise.all([
      this.http.get<any>(`${BASE}/pets/${id}/medical-records`).toPromise(),
      this.http.get<any>(`${BASE}/pets/${id}/vaccinations`).toPromise(),
      this.http.get<any>(`${BASE}/pets/${id}/medical-alerts`).toPromise(),
      this.http.get<any>(`${BASE}/pets/${id}/weights`).toPromise(),
    ]).then(([rec, vacc, alerts, weights]) => {
      this.records.set(rec?.data ?? []);
      this.vaccinations.set(vacc?.data ?? []);
      this.alerts.set(alerts?.data ?? []);
      this.weights.set(weights?.data ?? []);
      this.loadingMed.set(false);
    }).catch(() => this.loadingMed.set(false));
  }

  saveRecord(): void {
    if (this.recordForm.invalid) return;
    this.savingRecord.set(true);
    this.http.post<any>(`${BASE}/pets/${this.petId()}/medical-records`, this.recordForm.value)
      .subscribe({
        next: () => { this.savingRecord.set(false); this.recordModal.set(false); this.recordForm.reset({ record_type: 'Consulta general' }); this.loadMedical(); },
        error: () => this.savingRecord.set(false),
      });
  }

  saveVacc(): void {
    if (this.vaccForm.invalid) return;
    this.savingVacc.set(true);
    this.http.post<any>(`${BASE}/pets/${this.petId()}/vaccinations`, this.vaccForm.value)
      .subscribe({
        next: () => { this.savingVacc.set(false); this.vaccModal.set(false); this.vaccForm.reset(); this.loadMedical(); },
        error: () => this.savingVacc.set(false),
      });
  }

  saveAlert(): void {
    if (this.alertForm.invalid) return;
    this.savingAlert.set(true);
    this.http.post<any>(`${BASE}/pets/${this.petId()}/medical-alerts`, this.alertForm.value)
      .subscribe({
        next: () => { this.savingAlert.set(false); this.alertModal.set(false); this.alertForm.reset({ alert_type: 'allergy', severity: 'medium' }); this.loadMedical(); },
        error: () => this.savingAlert.set(false),
      });
  }

  saveWeight(): void {
    if (this.weightForm.invalid) return;
    this.savingWeight.set(true);
    this.http.post<any>(`${BASE}/pets/${this.petId()}/weights`, this.weightForm.value)
      .subscribe({
        next: () => { this.savingWeight.set(false); this.weightModal.set(false); this.weightForm.reset({ weight_unit: 'kg' }); this.loadMedical(); },
        error: () => this.savingWeight.set(false),
      });
  }

  deleteAlert(id: number): void {
    this.http.delete(`${BASE}/pets/${this.petId()}/medical-alerts/${id}`)
      .subscribe({ next: () => this.loadMedical() });
  }

  deleteVacc(id: number): void {
    this.http.delete(`${BASE}/pets/${this.petId()}/vaccinations/${id}`)
      .subscribe({ next: () => this.loadMedical() });
  }

  /* ── Documentos ── */
  loadDocuments(): void {
    this.loadingDocs.set(true);
    this.http.get<any>(`${BASE}/pets/${this.petId()}/medical-documents`).subscribe({
      next: res => { this.docs.set(res.data); this.loadingDocs.set(false); },
      error: () => this.loadingDocs.set(false),
    });
  }

  openUploadModal(): void {
    this.uploadModal.set(true);
    this.uploadError.set(null);
    this.uploadFileRef.set(null);
    this.uploadPreview.set(null);
    this.uploadForm.reset({ document_type: 'other' });
  }

  onUploadFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.uploadError.set('Solo se permiten PDF, JPG o PNG');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.uploadError.set('El archivo no puede superar 10MB');
      return;
    }

    this.uploadFileRef.set(file);
    this.uploadError.set(null);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = e => this.uploadPreview.set(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      this.uploadPreview.set(null);
    }

    if (!this.uploadForm.value.title) {
      this.uploadForm.patchValue({ title: file.name.replace(/\.[^.]+$/, '') });
    }
  }

  saveDocument(): void {
    if (!this.uploadFileRef()) { this.uploadError.set('Selecciona un archivo'); return; }
    if (this.uploadForm.invalid) return;

    this.uploading.set(true);
    this.uploadError.set(null);

    const fd = new FormData();
    fd.append('file', this.uploadFileRef()!);
    Object.entries(this.uploadForm.value).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') fd.append(k, String(v));
    });

    this.http.post<any>(`${BASE}/pets/${this.petId()}/medical-documents`, fd).subscribe({
      next: () => {
        this.uploading.set(false);
        this.uploadModal.set(false);
        this.loadDocuments();
      },
      error: err => {
        this.uploading.set(false);
        this.uploadError.set(err?.error?.message || 'Error al subir el documento');
      },
    });
  }

  deleteDocument(docId: number): void {
    this.http.delete(`${BASE}/pets/${this.petId()}/medical-documents/${docId}`)
      .subscribe({ next: () => this.loadDocuments() });
  }

  /* ── Helpers ── */
  getAge(): string {
    if (!this.pet()?.birth_date) return 'Edad desconocida';
    const months = Math.floor((Date.now() - new Date(this.pet().birth_date).getTime()) / (1000 * 60 * 60 * 24 * 30));
    if (months < 12) return `${months} meses`;
    return `${Math.floor(months / 12)} años`;
  }

  getSeverityColor(s: string): string {
    return ({ low: '#32B5BC', medium: '#FF9933', high: '#D97700', critical: '#D9534F' } as any)[s] ?? '#8A8078';
  }

  getSeverityLabel(s: string): string {
    return ({ low: 'Baja', medium: 'Media', high: 'Alta', critical: 'Crítica' } as any)[s] ?? s;
  }

  isDueVacc(vacc: any): boolean {
    if (!vacc.next_due_at) return false;
    return new Date(vacc.next_due_at) <= new Date();
  }

  getPublicUrl(): string {
    return `${window.location.origin}/p/${this.pet()?.tag?.public_code}`;
  }

  getDocIcon(mimeType: string): string {
    if (mimeType === 'application/pdf') return '📄';
    if (mimeType?.startsWith('image/')) return '🖼️';
    return '📎';
  }

  getDocTypeLabel(type: string): string {
    const map: Record<string, string> = {
      exam: 'Examen', xray: 'Radiografía', vaccination_card: 'Carnet',
      surgery: 'Cirugía', prescription: 'Receta', certificate: 'Certificado', other: 'Otro',
    };
    return map[type] ?? type;
  }

  getFileSize(bytes: number): string {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  filteredReminders = computed(() => {
    const all = this.reminders();
    const filter = this.reminderFilter();
    if (filter === 'all') return all;
    if (filter === 'pending') return all.filter(r => r.status === 'pending');
    if (filter === 'done') return all.filter(r => r.status === 'done' || r.status === 'dismissed');
    return all;
  });

  loadReminders(): void {
    this.loadingReminders.set(true);
    this.http.get<any>(`${BASE}/reminders?pet_id=${this.petId()}`).subscribe({
      next: res => { this.reminders.set(res.data); this.loadingReminders.set(false); },
      error: () => this.loadingReminders.set(false),
    });
  }

  saveReminder(): void {
    if (this.reminderForm.invalid) return;
    this.savingReminder.set(true);

    const payload = {
      ...this.reminderForm.value,
      pet_id: this.petId(),
    };

    this.http.post<any>(`${BASE}/reminders`, payload).subscribe({
      next: () => {
        this.savingReminder.set(false);
        this.reminderModal.set(false);
        this.reminderForm.reset({
          reminder_type: 'vaccine', recurrence: 'none',
          notify_email: true, notify_push: true, notify_sms: false,
          notify_days_before: 3,
        });
        this.loadReminders();
      },
      error: () => this.savingReminder.set(false),
    });
  }

  markDone(id: number): void {
    this.http.patch(`${BASE}/reminders/${id}`, { status: 'done' })
      .subscribe({ next: () => this.loadReminders() });
  }

  dismissReminder(id: number): void {
    this.http.patch(`${BASE}/reminders/${id}/dismiss`, {})
      .subscribe({ next: () => this.loadReminders() });
  }

  deleteReminder(id: number): void {
    this.http.delete(`${BASE}/reminders/${id}`)
      .subscribe({ next: () => this.loadReminders() });
  }

  isOverdue(r: any): boolean {
    return r.status === 'pending' && new Date(r.due_at) < new Date();
  }

  getReminderIcon(type: string): string {
    const map: Record<string, string> = {
      vaccine: '💉', deworming: '🪱', medication: '💊',
      appointment: '🏥', birthday: '🎂', checkup: '🩺', other: '🔔',
    };
    return map[type] ?? '🔔';
  }

  getReminderRecurrenceLabel(r: string): string {
    const map: Record<string, string> = {
      weekly: 'Semanal', monthly: 'Mensual', yearly: 'Anual',
    };
    return map[r] ?? r;
  }

  private loadPlan(): void {
    this.subService.getMySubscription().subscribe({
      next: res => this.currentPlan.set(res.data?.plan ?? null),
      error: () => { },
    });
  }

  // Helpers de features
  hasFeature(key: string): boolean {
    return this.currentPlan()?.features?.[key] === true;
  }
}