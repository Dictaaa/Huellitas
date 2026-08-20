// src/app/features/planes/pages/planes/planes.ts
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { environment }          from '../../../../../environments/environment';
import Swal                     from 'sweetalert2';
import {
  SubscriptionService, Plan
} from '../../../../core/services/subscription.service';
import { AuthService } from '../../../../core/services/auth.service';

interface PlanGroup {
  family:  string;
  label:   string;
  monthly: Plan;
  yearly:  Plan;
}

@Component({
  selector:    'app-planes',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './planes.html',
  styleUrl:    './planes.scss',
})
export class Planes implements OnInit {

  private subService = inject(SubscriptionService);
  private auth       = inject(AuthService);
  private router     = inject(Router);

  allPlans      = signal<Plan[]>([]);
  loading       = signal(true);
  selecting     = signal<number | null>(null);
  error         = signal<string | null>(null);
  billingPeriod = signal<'monthly' | 'yearly'>('yearly');
  isProd        = environment.production;

  /* ── Agrupar planes por familia ── */
  planGroups = computed<PlanGroup[]>(() => {
    const monthly = this.allPlans().filter(p => p.billing_period === 'monthly');
    const yearly  = this.allPlans().filter(p => p.billing_period === 'yearly');

    return [
      { family: 'basico',   label: 'Básico'   },
      { family: 'plus',     label: 'Plus'      },
      { family: 'familiar', label: 'Familiar'  },
      { family: 'premium',  label: 'Premium'   },
    ]
    .map(f => ({
      ...f,
      monthly: monthly.find(p => p.slug === `${f.family}-mensual`)!,
      yearly:  yearly.find(p  => p.slug === `${f.family}-anual`)!,
    }))
    .filter(g => g.monthly && g.yearly);
  });

  visiblePlans = computed(() =>
    this.planGroups().map(g =>
      this.billingPeriod() === 'monthly' ? g.monthly : g.yearly
    )
  );

  /* ── Init ── */
  ngOnInit(): void {
  this.subService.getPlans().subscribe({
    next: res => {
      this.allPlans.set(res.data);
      this.loading.set(false);
      this.checkPendingPlan();  // ← agrega esto
    },
    error: () => this.loading.set(false),
  });
}

private checkPendingPlan(): void {
  const pendingId = localStorage.getItem('huellita_plan_pending');
  if (!pendingId || !this.auth.isLoggedIn()) return;

  localStorage.removeItem('huellita_plan_pending');

  // Buscar el plan y abrir el Swal automáticamente
  const plan = this.allPlans().find(p => p.id === Number(pendingId));
  if (plan) {
    setTimeout(() => this.selectPlan(plan), 500);
  }
}

  /* ── Toggle ── */
  setPeriod(p: 'monthly' | 'yearly'): void { this.billingPeriod.set(p); }

  /* ── Ahorro anual ── */
  getSavings(group: PlanGroup): string {
    const saving = (group.monthly.price * 12) - group.yearly.price;
    return this.formatPrice(saving, group.yearly.currency);
  }

  /* ── Seleccionar plan → Swal de pago ── */
  async selectPlan(plan: Plan): Promise<void> {
    this.error.set(null);

    // Si no está logueado → redirigir a registro
  if (!this.auth.isLoggedIn()) {
    // Guarda el plan seleccionado para retomarlo después
    localStorage.setItem('huellita_plan_pending', String(plan.id));

    this.router.navigate(['/login']);
    return;
  }

    await Swal.fire({
      title: `📋 ${plan.name.replace(' Mensual','').replace(' Anual','')}`,
      html: `
        <div style="font-family:'Inter',sans-serif">

          <!-- Resumen del plan -->
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;
                      border-radius:14px;overflow:hidden;margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;
                        padding:10px 16px;border-bottom:1px solid #E2E8F0">
              <span style="font-size:13px;color:#64748B">Plan</span>
              <strong style="font-size:13px;color:#1E293B">
                ${plan.name.replace(' Mensual','').replace(' Anual','')}
              </strong>
            </div>
            <div style="display:flex;justify-content:space-between;
                        padding:10px 16px;border-bottom:1px solid #E2E8F0">
              <span style="font-size:13px;color:#64748B">Mascotas</span>
              <strong style="font-size:13px;color:#1E293B">${plan.max_pets}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;
                        padding:10px 16px;border-bottom:1px solid #E2E8F0">
              <span style="font-size:13px;color:#64748B">Período</span>
              <strong style="font-size:13px;color:#1E293B">
                ${plan.billing_period === 'yearly' ? '1 año' : '1 mes'}
              </strong>
            </div>
            <div style="display:flex;justify-content:space-between;
                        padding:12px 16px;background:#FFF5E0">
              <span style="font-size:13px;font-weight:700;color:#8A8078">Total</span>
              <strong style="font-size:22px;font-weight:800;color:#FF9933">
                ${this.formatPrice(plan.price, plan.currency)}
              </strong>
            </div>
          </div>

          <!-- WOMPI -->
          <button id="btn-wompi"
            style="width:100%;padding:14px;background:#00B1EB;color:white;
                   border:none;border-radius:50px;font-size:15px;font-weight:700;
                   cursor:pointer;display:flex;align-items:center;
                   justify-content:center;gap:10px;margin-bottom:10px;
                   font-family:inherit">
            <span style="width:26px;height:26px;background:white;color:#00B1EB;
                         border-radius:50%;display:inline-flex;align-items:center;
                         justify-content:center;font-weight:800;font-size:13px">
              W
            </span>
            Pagar con WOMPI
            <span style="margin-left:auto;font-size:13px;opacity:.85">
              ${this.formatPrice(plan.price, plan.currency)}
            </span>
          </button>

          <!-- Simular — solo DEV -->
          ${!this.isProd ? `
          <button id="btn-sim"
            style="width:100%;padding:12px;background:#F1F5F9;color:#1E293B;
                   border:2px dashed #94A3B8;border-radius:50px;font-size:13px;
                   font-weight:600;cursor:pointer;font-family:inherit;
                   margin-bottom:10px">
            🧪 Simular pago (DEV)
          </button>
          ` : ''}

        </div>
      `,
      showConfirmButton: false,
      showCloseButton:   true,
      allowOutsideClick: true,
      customClass: { popup: 'swal-placa-popup' },
      didOpen: () => {

        // ── WOMPI ──────────────────────────────────────
        document.getElementById('btn-wompi')
          ?.addEventListener('click', () => {
            Swal.close();
            this.payWithWompi(plan);
          });

        // ── Simular (DEV) ───────────────────────────────
       // En el didOpen del Swal de selectPlan():
document.getElementById('btn-sim')
  ?.addEventListener('click', () => {
    Swal.close();
    Swal.fire({
      title: 'Verificando plan...', allowOutsideClick: false,
      showConfirmButton: false, didOpen: () => Swal.showLoading(),
    });
    this.simulatePay(plan);  // ← ya maneja prorrateo y downgrade
  });
      },
    });
  }

  /* ── Pago simulado (DEV) — DOS PASOS ── */
private simulatePay(plan: Plan): void {
  this.selecting.set(plan.id);

  // PASO 1 — SIN transaction_id
  this.subService.createSubscription({
    plan_id:          plan.id,
    payment_provider: 'simulado',
    amount:           plan.price,
    currency:         plan.currency,
  }).subscribe({
    next: () => {
      // No tenía plan → activado directo
      this.selecting.set(null);
      Swal.close();
      this.router.navigate(['/dashboard']);
    },
    error: async (err) => {
      this.selecting.set(null);

      // ── Upgrade con prorrateo ────────────────────────
      if (err?.error?.code === 'PRORRATEO_REQUIRED') {
        Swal.close();
        await this.mostrarProrrateo(plan, err.error.prorrateo);
        return;
      }

      if (err?.error?.code === 'DOWNGRADE_PET_LIMIT') {
  Swal.fire({
    title:  '⚠️ No puedes bajar de plan',
    html:   `Tienes <strong>${err.error.data.pets_actuales} mascotas</strong> registradas pero el plan nuevo solo permite <strong>${err.error.data.max_nuevo_plan}</strong>.<br><br>Elimina <strong>${err.error.data.diferencia}</strong> mascota(s) desde "Mis mascotas" para poder cambiar.`,
    icon:   'warning',
    confirmButtonText: 'Entendido',
    confirmButtonColor: '#FF9933',
  });
  return;
}

      // ── Downgrade — confirmar sin cobro ─────────────
      if (err?.error?.code === 'DOWNGRADE_CONFIRM') {
        Swal.close();
        const p = err.error.prorrateo;
        const result = await Swal.fire({
          title:             '⬇️ Bajar de plan',
          html: `
            <p style="font-size:14px;color:#64748B;margin:0 0 14px;line-height:1.6">
              Cambiarás de <strong>${p.plan_actual}</strong> a
              <strong>${p.plan_nuevo}</strong>.
            </p>
            <div style="background:#FFF5E0;border-radius:12px;padding:14px;
                        font-size:13px;color:#8A8078;text-align:left">
              ⚠️ El nuevo plan tiene menos funciones y mascotas disponibles.
              Cambio inmediato por los <strong>${p.dias_restantes} días restantes</strong>.
              Sin cobro adicional.
            </div>
          `,
          showCancelButton:  true,
          confirmButtonText: 'Sí, cambiar',
          cancelButtonText:  'Cancelar',
          confirmButtonColor:'#FF9933',
        });

        if (!result.isConfirmed) return;

        Swal.fire({
          title: 'Cambiando plan...', allowOutsideClick: false,
          showConfirmButton: false, didOpen: () => Swal.showLoading(),
        });
        this.confirmarPlan(plan, 0, `DOWNGRADE-${Date.now()}`);
        return;
      }

      Swal.close();
      this.error.set(err?.error?.message || 'Error al activar el plan');
    },
  });
}

private async mostrarProrrateo(plan: Plan, p: any): Promise<void> {
  const fmt = (n: number) => new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: p.currency, maximumFractionDigits: 0,
  }).format(n);

  await Swal.fire({
    title: '💳 Diferencia a pagar',
    html: `
      <div style="font-family:'Inter',sans-serif">
        <p style="font-size:14px;color:#64748B;margin:0 0 14px;line-height:1.6">
          Ya tienes el plan <strong>${p.plan_actual}</strong>.
          Solo pagas la diferencia por los
          <strong>${p.dias_restantes} días restantes</strong>.
        </p>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;
                    border-radius:14px;overflow:hidden;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;
                      padding:10px 16px;border-bottom:1px solid #E2E8F0">
            <span style="font-size:13px;color:#64748B">Plan actual</span>
            <strong style="font-size:13px">${p.plan_actual}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;
                      padding:10px 16px;border-bottom:1px solid #E2E8F0">
            <span style="font-size:13px;color:#64748B">Plan nuevo</span>
            <strong style="font-size:13px">${p.plan_nuevo}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;
                      padding:12px 16px;background:#FFF5E0">
            <span style="font-size:13px;font-weight:700;color:#8A8078">Total</span>
            <strong style="font-size:22px;font-weight:800;color:#FF9933">
              ${fmt(p.monto)}
            </strong>
          </div>
        </div>

        <button id="btn-wompi-pro"
          style="width:100%;padding:14px;background:#00B1EB;color:white;
                 border:none;border-radius:50px;font-size:15px;font-weight:700;
                 cursor:pointer;display:flex;align-items:center;
                 justify-content:center;gap:10px;margin-bottom:10px;
                 font-family:inherit">
          <span style="width:26px;height:26px;background:white;color:#00B1EB;
                       border-radius:50%;display:inline-flex;align-items:center;
                       justify-content:center;font-weight:800;font-size:13px">W</span>
          Pagar con WOMPI
          <span style="margin-left:auto;font-size:13px;opacity:.85">${fmt(p.monto)}</span>
        </button>

        ${!this.isProd ? `
        <button id="btn-sim-pro"
          style="width:100%;padding:12px;background:#F1F5F9;color:#1E293B;
                 border:2px dashed #94A3B8;border-radius:50px;font-size:13px;
                 font-weight:600;cursor:pointer;font-family:inherit;margin-bottom:10px">
          🧪 Simular pago diferencia (DEV)
        </button>
        ` : ''}

        <button id="btn-cancel-pro"
          style="width:100%;padding:10px;background:none;color:#94A3B8;
                 border:none;font-size:13px;cursor:pointer;font-family:inherit">
          Cancelar
        </button>
      </div>
    `,
    showConfirmButton: false,
    showCloseButton:   true,
    allowOutsideClick: true,
    customClass: { popup: 'swal-placa-popup' },
    didOpen: () => {
      document.getElementById('btn-wompi-pro')
        ?.addEventListener('click', () => {
          Swal.close();
          this.payWithWompi(plan);
        });

      document.getElementById('btn-sim-pro')
        ?.addEventListener('click', () => {
          Swal.close();
          Swal.fire({
            title: 'Simulando...', allowOutsideClick: false,
            showConfirmButton: false, didOpen: () => Swal.showLoading(),
          });
          this.confirmarPlan(plan, p.monto, `SIM-PRO-${Date.now()}`);
        });

      document.getElementById('btn-cancel-pro')
        ?.addEventListener('click', () => Swal.close());
    },
  });
}

// PASO 3 — confirmar con transaction_id
private confirmarPlan(plan: Plan, monto: number, transactionId: string): void {
  this.subService.createSubscription({
    plan_id:                 plan.id,
    payment_provider:        'simulado',
    external_transaction_id: transactionId,
    amount:                  monto,
    currency:                plan.currency,
    payment_metadata:        { prorrateo: monto > 0 },
  }).subscribe({
    next: () => {
      Swal.close();
      this.router.navigate(['/dashboard']);
    },
    error: err => {
      Swal.close();
      this.error.set(err?.error?.message || 'Error al activar el plan');
    },
  });
}

  /* ── Pago WOMPI (PROD) ── */
  private payWithWompi(plan: Plan): void {
    const user = this.auth.currentUser();
    if (!user) return;

    const reference = `HLL-${user.id}-${plan.id}-${Date.now()}`;

    const params = new URLSearchParams({
      'public-key':              (environment as any).wompiPublicKey ?? '',
      currency:                  'COP',
      'amount-in-cents':         String(plan.price * 100),
      reference,
      'redirect-url':            `${window.location.origin}/planes/confirmacion`,
      'customer-data:email':     user.email,
      'customer-data:full-name': `${user.first_name} ${user.last_name}`,
    });

    window.location.href = `https://checkout.wompi.co/p/?${params.toString()}`;
  }

  /* ── Helpers ── */
  formatPrice(price: number, currency = 'COP'): string {
    return new Intl.NumberFormat('es-CO', {
      style:                 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  }

  getPlanFeatures(plan: Plan): { label: string; included: boolean }[] {
    const defs = [
      { key: 'qr_profile',      label: 'Perfil QR público'  },
      { key: 'lost_alert',      label: 'Alerta de pérdida'  },
      { key: 'medical_history', label: 'Historial médico'   },
      { key: 'reminders',       label: 'Recordatorios'      },
      { key: 'documents',       label: 'Documentos médicos' },
      { key: 'multi_pet',       label: 'Múltiples mascotas' },
    ];
    return defs.map(d => ({
      label:    d.label,
      included: plan.features?.[d.key] === true,
    }));
  }

  isPopular(plan: Plan): boolean {
    return plan.slug.startsWith('plus') || plan.slug.startsWith('familiar');
  }

  skipForNow(): void { this.router.navigate(['/login']); }
}