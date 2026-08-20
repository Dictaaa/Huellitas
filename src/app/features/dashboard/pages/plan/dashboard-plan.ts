// src/app/features/dashboard/pages/plan/dashboard-plan.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule }   from '@angular/common';
import { RouterModule }   from '@angular/router';
import Swal               from 'sweetalert2';
import {
  SubscriptionService, Subscription, Plan
} from '../../../../core/services/subscription.service';
import { AuthService }    from '../../../../core/services/auth.service';
import { environment }    from '../../../../../environments/environment';

@Component({
  selector:    'app-dashboard-plan',
  standalone:  true,
  imports:     [CommonModule, RouterModule],
  templateUrl: './dashboard-plan.html',
  styleUrl:    './dashboard-plan.scss',
})
export class DashboardPlan implements OnInit {

  private subService = inject(SubscriptionService);
  private auth       = inject(AuthService);

  sub          = signal<Subscription | null>(null);
  plans        = signal<Plan[]>([]);
  loading      = signal(true);
  noSub        = signal(false);

  changePlanOpen = signal(false);
  selecting      = signal<number | null>(null);
  upgradeError   = signal<string | null>(null);
  upgradeSuccess = signal(false);

  cancelConfirm  = signal(false);
  cancelling     = signal(false);

  isProd = environment.production;

  ngOnInit(): void {
    this.loadSub();
    this.subService.getPlans().subscribe({
      next: res => this.plans.set(res.data),
    });
    this.checkWompiReturn();
  }

  private loadSub(): void {
    this.loading.set(true);
    this.subService.getMySubscription().subscribe({
      next:  res => { this.sub.set(res.data); this.loading.set(false); },
      error: err => {
        this.loading.set(false);
        if (err?.status === 404) this.noSub.set(true);
      },
    });
  }

  /* ── Detectar retorno de WOMPI ── */
  private checkWompiReturn(): void {
    const url      = new URL(window.location.href);
    const upgraded = url.searchParams.get('upgraded');
    const ref      = localStorage.getItem('huellita_upgrade_ref');
    const planId   = localStorage.getItem('huellita_upgrade_plan');
    const monto    = localStorage.getItem('huellita_upgrade_monto');

    if (upgraded !== '1' || !ref || !planId) return;

    localStorage.removeItem('huellita_upgrade_ref');
    localStorage.removeItem('huellita_upgrade_plan');
    localStorage.removeItem('huellita_upgrade_monto');
    window.history.replaceState({}, '', '/dashboard/plan');

    // Esperar a que los planes carguen
    const interval = setInterval(() => {
      const plan = this.plans().find(p => p.id === Number(planId));
      if (!plan) return;
      clearInterval(interval);
      this.confirmarCambioPlan(plan, Number(monto), ref);
    }, 200);
  }

  /* ── Cambiar plan — PASO 1: sin transaction_id ── */
  selectNewPlan(plan: Plan): void {
    if (this.isCurrentPlan(plan)) return;

    this.selecting.set(plan.id);
    this.upgradeError.set(null);

    // Primer intento SIN transaction_id → back responde 402 si hay prorrateo
    this.subService.createSubscription({
      plan_id:          plan.id,
      payment_provider: 'simulado',
      amount:           plan.price,
      currency:         plan.currency,
    }).subscribe({
      next: () => {
        // Sin plan anterior → activado directo
        this.selecting.set(null);
        this.upgradeSuccess.set(true);
        this.changePlanOpen.set(false);
        this.loadSub();
        Swal.fire({
          title:             '¡Plan activado! 🎉',
          text:              `Ahora tienes el ${plan.name}.`,
          icon:              'success',
          confirmButtonText: '¡Listo!',
          confirmButtonColor:'#FF9933',
          timer:             3000,
          timerProgressBar:  true,
        });
      },
      error: async (err) => {
  this.selecting.set(null);

  if (err?.error?.code === 'PRORRATEO_REQUIRED') {
    this.changePlanOpen.set(false);
    await this.mostrarPagoProrrateo(plan, err.error.prorrateo);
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

  // ── Downgrade — solo confirmar sin pago ──────────────
  if (err?.error?.code === 'DOWNGRADE_CONFIRM') {
    this.changePlanOpen.set(false);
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
          El cambio aplica inmediatamente por los
          <strong>${p.dias_restantes} días restantes</strong>.
          No se realiza ningún cobro adicional.
        </div>
      `,
      icon:              undefined,
      showCancelButton:  true,
      confirmButtonText: 'Sí, cambiar plan',
      cancelButtonText:  'Cancelar',
      confirmButtonColor:'#FF9933',
      cancelButtonColor: '#E2E8F0',
    });

    if (!result.isConfirmed) return;

    // Confirmar sin pago — envía con transaction_id dummy
    Swal.fire({
      title: 'Cambiando plan...', allowOutsideClick: false,
      showConfirmButton: false, didOpen: () => Swal.showLoading(),
    });
    await this.confirmarCambioPlan(plan, 0, `DOWNGRADE-${Date.now()}`);
    return;
  }

  this.upgradeError.set(err?.error?.message || 'Error al cambiar plan');
},
    });
  }

  /* ── PASO 2: Mostrar Swal con opciones de pago ── */
  private async mostrarPagoProrrateo(plan: Plan, p: any): Promise<void> {
    const formato = (n: number) => new Intl.NumberFormat('es-CO', {
      style: 'currency', currency: p.currency, maximumFractionDigits: 0,
    }).format(n);

    await Swal.fire({
      title: '💳 Diferencia a pagar',
      html: `
        <div style="font-family:'Inter',sans-serif">

          <p style="font-size:14px;color:#64748B;margin:0 0 14px;line-height:1.6">
            Ya tienes el plan <strong>${p.plan_actual}</strong>.
            Solo pagas la diferencia proporcional por los
            <strong>${p.dias_restantes} días restantes</strong>.
          </p>

          <!-- Resumen -->
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;
                      border-radius:14px;overflow:hidden;margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;
                        padding:10px 16px;border-bottom:1px solid #E2E8F0">
              <span style="font-size:13px;color:#64748B">Plan actual</span>
              <strong style="font-size:13px;color:#1E293B">${p.plan_actual}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;
                        padding:10px 16px;border-bottom:1px solid #E2E8F0">
              <span style="font-size:13px;color:#64748B">Plan nuevo</span>
              <strong style="font-size:13px;color:#1E293B">${p.plan_nuevo}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;
                        padding:10px 16px;border-bottom:1px solid #E2E8F0">
              <span style="font-size:13px;color:#64748B">Días restantes</span>
              <strong style="font-size:13px;color:#1E293B">${p.dias_restantes} días</strong>
            </div>
            <div style="display:flex;justify-content:space-between;
                        padding:12px 16px;background:#FFF5E0">
              <span style="font-size:13px;font-weight:700;color:#8A8078">
                Total a pagar ahora
              </span>
              <strong style="font-size:22px;font-weight:800;color:#FF9933">
                ${formato(p.monto)}
              </strong>
            </div>
          </div>

          <!-- WOMPI -->
          <button id="btn-wompi-upg"
            style="width:100%;padding:14px;background:#00B1EB;color:white;
                   border:none;border-radius:50px;font-size:15px;font-weight:700;
                   cursor:pointer;display:flex;align-items:center;
                   justify-content:center;gap:10px;margin-bottom:10px;
                   font-family:inherit">
            <span style="width:26px;height:26px;background:white;color:#00B1EB;
                         border-radius:50%;display:inline-flex;align-items:center;
                         justify-content:center;font-weight:800;font-size:13px">W</span>
            Pagar con WOMPI
            <span style="margin-left:auto;font-size:13px;opacity:.85">
              ${formato(p.monto)}
            </span>
          </button>

          <!-- Simular solo DEV -->
          ${!this.isProd ? `
          <button id="btn-sim-upg"
            style="width:100%;padding:12px;background:#F1F5F9;color:#1E293B;
                   border:2px dashed #94A3B8;border-radius:50px;font-size:13px;
                   font-weight:600;cursor:pointer;font-family:inherit;
                   margin-bottom:10px">
            🧪 Simular pago diferencia (DEV)
          </button>
          ` : ''}

          <button id="btn-cancel-upg"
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

        // WOMPI
        document.getElementById('btn-wompi-upg')
          ?.addEventListener('click', () => {
            Swal.close();
            this.pagarConWompi(plan, p);
          });

        // Simular DEV
        document.getElementById('btn-sim-upg')
          ?.addEventListener('click', async () => {
            Swal.close();
            Swal.fire({
              title:             'Simulando pago...',
              allowOutsideClick: false,
              showConfirmButton: false,
              didOpen:           () => Swal.showLoading(),
            });
            await this.confirmarCambioPlan(plan, p.monto, `SIM-PRO-${Date.now()}`);
          });

        // Cancelar
        document.getElementById('btn-cancel-upg')
          ?.addEventListener('click', () => Swal.close());
      },
    });
  }

  /* ── Pagar con WOMPI ── */
  private pagarConWompi(plan: Plan, p: any): void {
    const user = this.auth.currentUser();
    if (!user) return;

    const reference = `UPGRADE-${user.id}-${plan.id}-${Date.now()}`;
    localStorage.setItem('huellita_upgrade_ref',   reference);
    localStorage.setItem('huellita_upgrade_plan',  String(plan.id));
    localStorage.setItem('huellita_upgrade_monto', String(p.monto));

    const params = new URLSearchParams({
      'public-key':          (environment as any).wompiPublicKey ?? '',
      currency:              'COP',
      'amount-in-cents':     String(p.monto * 100),
      reference,
      'redirect-url':        `${window.location.origin}/dashboard/plan?upgraded=1`,
      'customer-data:email': user.email,
      'customer-data:full-name': `${user.first_name} ${user.last_name}`,
    });

    window.location.href = `https://checkout.wompi.co/p/?${params.toString()}`;
  }

  /* ── PASO 3: Confirmar con transaction_id ── */
  private confirmarCambioPlan(
    plan: Plan, monto: number, transactionId: string
  ): Promise<void> {
    return new Promise((resolve) => {
      this.subService.createSubscription({
        plan_id:                  plan.id,
        payment_provider:         'simulado',
        external_transaction_id:  transactionId,
        amount:                   monto,
        currency:                 plan.currency,
        payment_metadata:         { prorrateo: true },
      }).subscribe({
        next: () => {
          Swal.close();
          this.upgradeSuccess.set(true);
          this.loadSub();
          Swal.fire({
            title:             '¡Plan actualizado! 🎉',
            text:              `Ahora tienes el ${plan.name}.`,
            icon:              'success',
            confirmButtonText: '¡Listo!',
            confirmButtonColor:'#FF9933',
            timer:             3000,
            timerProgressBar:  true,
          });
          resolve();
        },
        error: err => {
          Swal.close();
          this.upgradeError.set(err?.error?.message || 'Error al cambiar plan');
          resolve();
        },
      });
    });
  }

  /* ── Cancelar suscripción ── */
  cancelSubscription(): void {
    this.cancelling.set(true);
    this.subService.cancelSubscription().subscribe({
      next: () => {
        this.cancelling.set(false);
        this.cancelConfirm.set(false);
        this.loadSub();
      },
      error: () => this.cancelling.set(false),
    });
  }

  /* ── Helpers ── */
  formatPrice(plan: Plan): string {
    if (plan.price === 0) return 'Gratis';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency', currency: plan.currency,
      maximumFractionDigits: 0,
    }).format(plan.price);
  }

  getStatusLabel(sub: Subscription): string {
    const map: Record<number, string> = {
      1: '✅ Activa', 2: '⏳ Pendiente',
      3: '❌ Cancelada', 4: '⌛ Vencida',
    };
    return map[sub.status_id] ?? 'Desconocido';
  }

  isCurrentPlan(plan: Plan): boolean {
    return plan.id === this.sub()?.plan?.id;
  }

  openChangePlan(): void {
    this.changePlanOpen.set(true);
    this.upgradeError.set(null);
    this.upgradeSuccess.set(false);
  }
}