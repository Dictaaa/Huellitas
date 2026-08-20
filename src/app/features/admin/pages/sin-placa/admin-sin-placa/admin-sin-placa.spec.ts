import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminSinPlaca } from './admin-sin-placa';

describe('SinPlaca', () => {
  let component: AdminSinPlaca;
  let fixture: ComponentFixture<AdminSinPlaca>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminSinPlaca],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminSinPlaca);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
