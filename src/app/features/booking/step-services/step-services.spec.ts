import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StepServices } from './step-services';

describe('StepServices', () => {
  let component: StepServices;
  let fixture: ComponentFixture<StepServices>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StepServices],
    }).compileComponents();

    fixture = TestBed.createComponent(StepServices);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
