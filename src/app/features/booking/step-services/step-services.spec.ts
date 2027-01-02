import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StepServices } from './step-services';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

describe('StepServices', () => {
  let component: StepServices;
  let fixture: ComponentFixture<StepServices>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StepServices],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(StepServices);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
