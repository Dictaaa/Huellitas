// src/app/core/services/subscription.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { tap }                from 'rxjs';
import { API }                from './api.endpoints';

export interface Plan {
  id:             number;
  name:           string;
  slug:           string;
  description:    string;
  price:          number;
  currency:       string;
  billing_period: 'monthly' | 'yearly' | 'one_time';
  max_pets:       number;
  features:       Record<string, boolean>;
  active:         boolean;
}

export interface Subscription {
  id:          number;
  status_id:   number;
  starts_at:   string;
  ends_at:     string | null;
  renews_at:   string | null;
  plan:        Plan;
  status:      { name: string };
  pets?:       any[];
  days_remaining:  number | null;
  pets_used:       number;
  pets_available:  number;
}

export interface CreateSubscriptionPayload {
  plan_id:                  number;
  payment_provider:         string;
  external_transaction_id?: string;
  amount:                   number;
  currency:                 string;
  payment_metadata?:        any;
}

@Injectable({ providedIn: 'root' })
export class SubscriptionService {

  private http = inject(HttpClient);

  getPlans() {
    return this.http.get<{ data: Plan[] }>(API.PLANS);
  }

  getMySubscription() {
    return this.http.get<{ data: Subscription }>(API.SUBSCRIPTIONS.ME);
  }

  createSubscription(payload: CreateSubscriptionPayload) {
    return this.http.post<{ data: any; message: string }>(
      API.SUBSCRIPTIONS.CREATE, payload
    );
  }

  cancelSubscription() {
    return this.http.post<{ message: string }>(API.SUBSCRIPTIONS.CANCEL, {});
  }
}