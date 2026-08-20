import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminPlacas } from './admin-placas';

describe('AdminPlacas', () => {
  let component: AdminPlacas;
  let fixture: ComponentFixture<AdminPlacas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminPlacas],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPlacas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
