import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlacaNotice } from './placa-notice';

describe('PlacaNotice', () => {
  let component: PlacaNotice;
  let fixture: ComponentFixture<PlacaNotice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlacaNotice],
    }).compileComponents();

    fixture = TestBed.createComponent(PlacaNotice);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
