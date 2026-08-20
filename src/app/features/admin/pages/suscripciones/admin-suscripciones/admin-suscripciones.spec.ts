import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminSuscripciones } from './admin-suscripciones';

describe('AdminSuscripciones', () => {
  let component: AdminSuscripciones;
  let fixture: ComponentFixture<AdminSuscripciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminSuscripciones],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminSuscripciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
