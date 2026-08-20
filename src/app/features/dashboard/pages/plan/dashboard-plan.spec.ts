import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardPlan } from './dashboard-plan';

describe('DashboardPlan', () => {
  let component: DashboardPlan;
  let fixture: ComponentFixture<DashboardPlan>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPlan],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPlan);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
