import { Component, AfterViewInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements AfterViewInit, OnDestroy {

  private observer!: IntersectionObserver;
  private auth = inject(AuthService);
  private router = inject(Router);

  goToStart(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    // login.ts, home.ts, register.ts
    this.router.navigate([this.auth.getHomeRoute()]);
  }

  goToPlans(): void {
    this.router.navigate(['/planes']);
    return;
  }

  ngAfterViewInit(): void {
    this.observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          const siblings = Array.from(
            el.parentElement?.querySelectorAll('.reveal') ?? []
          );
          const delay = siblings.indexOf(el) * 90;
          setTimeout(() => el.classList.add('visible'), delay);
          this.observer.unobserve(el);
        }
      }),
      { threshold: 0.14 }
    );
    document.querySelectorAll('.reveal').forEach(el => this.observer.observe(el));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}