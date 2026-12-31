import {Component, inject} from '@angular/core';
import {BranchService} from '../../../core/api/branch.service';
import {CatalogApiService} from '../../../core/api/catalog.api.service';
import {BookingStateService} from '../booking-state.service';
import {Router} from '@angular/router';
import {rxResource} from '@angular/core/rxjs-interop';
import {forkJoin, map, tap} from 'rxjs';
import {MatButton} from '@angular/material/button';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatRadioModule} from '@angular/material/radio';
import {Branch} from '../../../core/models/branch';

@Component({
  imports: [
    MatButton,
    MatProgressSpinnerModule,
    MatRadioModule
  ],
  selector: 'app-step-services',
  styleUrl: './step-services.scss',
  templateUrl: './step-services.html',
})
export class StepServices {
  private readonly branchService = inject(BranchService);
  private readonly catalogApiService = inject(CatalogApiService);
  protected readonly bookingState = inject(BookingStateService);
  private readonly router = inject(Router);

  readonly branches = rxResource({
    stream: () => this.branchService.getActiveBranches()
      .pipe(map((page) => page.content)),
  })

  onBranchChange(branchId: string): void {
    const selectedBranch = this.branches.value()?.content.find(
      (branch) => branch.id === branchId,
    );

    if (!selectedBranch) {
      return;
    }

    this.bookingState.setBranch(selectedBranch);
  }

  readonly catalog = rxResource({
    params: () => this.bookingState.branch()?.id,
    stream: ({params: branchId}) =>
      forkJoin({
        services: this.catalogApiService.getServicesByBranch(branchId),
        categories: this.catalogApiService.getActiveCategories()
      })
        .pipe(
          tap(result =>{
            const availableIds = new Set(
              result.services.content.map((service) => service.id),
            );

            const selectedServices = this.bookingState.services();

            const filteredServices =
              selectedServices.filter(service => availableIds.has(service.id));

            this.bookingState.setServices(filteredServices);
          })
        )
  })


}

