// src/app/features/home/pages/home/home.ts

import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';   // ← necesario para routerLink

@Component({
  selector:    'app-home',
  standalone:  true,
  imports:     [CommonModule, RouterModule],        // ← RouterModule aquí
  templateUrl: './home.html',
  styleUrl:    './home.scss',
})
export class Home implements AfterViewInit, OnDestroy {

  private observer!: IntersectionObserver;

  ngAfterViewInit(): void {
    this.observer = new IntersectionObserver(
      entries => entries.forEach((entry, _) => {
        if (entry.isIntersecting) {
          const el       = entry.target as HTMLElement;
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