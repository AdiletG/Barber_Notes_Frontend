import { Component, computed, inject } from '@angular/core';
import { BranchService } from '../../../core/api/branch.service';
import { CatalogApiService } from '../../../core/api/catalog.api.service';
import { BookingStateService } from '../booking-state.service';
import { Router } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, map, tap } from 'rxjs';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { CatalogService } from '../../../core/models/catalog-service';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { formatDuration } from '../format-duration';
import { DecimalPipe } from '@angular/common';

@Component({
  imports: [MatButton, MatProgressSpinnerModule, MatRadioModule, MatCheckboxModule, DecimalPipe],
  selector: 'app-step-services',
  styleUrl: './step-services.scss',
  templateUrl: './step-services.html',
})
export class StepServices {
  private readonly branchService = inject(BranchService);
  private readonly catalogApiService = inject(CatalogApiService);
  protected readonly bookingState = inject(BookingStateService);
  private readonly router = inject(Router);

  protected readonly branches = rxResource({
    stream: () => this.branchService.getActiveBranches().pipe(map((page) => page.content)),
  });

  protected readonly catalog = rxResource({
    params: () => this.bookingState.branch()?.id,
    stream: ({ params: branchId }) =>
      forkJoin({
        services: this.catalogApiService.getServicesByBranch(branchId),
        categories: this.catalogApiService.getActiveCategories(),
      }).pipe(
        tap((result) => {
          const availableIds = new Set(result.services.content.map((service) => service.id));

          const selectedServices = this.bookingState.services();

          const filteredServices = selectedServices.filter((service) =>
            availableIds.has(service.id)
          );

          this.bookingState.setServices(filteredServices);
        })
      ),
  });

  onBranchChange(branchId: string): void {
    const selectedBranch = this.branches.value()?.find((branch) => branch.id === branchId);

    if (selectedBranch) {
      this.bookingState.setBranch(selectedBranch);
    }
  }

  protected readonly groups = computed(() => {
    if (!this.catalog.hasValue()) return [];
    const { services, categories } = this.catalog.value();
    const groups = categories.content
      .map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        items: services.content.filter((service) => service.categoryId === category.id),
      }))
      .filter((group) => group.items.length > 0);

    const categoryIds = new Set(categories.content.map((category) => category.id));

    const otherServices = services.content.filter(
      (service) => !categoryIds.has(service.categoryId)
    );

    if (otherServices.length > 0) {
      groups.push({
        id: 'other',
        name: 'Другое',
        description: null,
        items: otherServices,
      });
    }

    return groups;
  });

  protected toggle(service: CatalogService): void {
    const selectedServices = this.bookingState.services();
    const next = selectedServices.some((s) => s.id === service.id)
      ? selectedServices.filter((s) => s.id !== service.id)
      : [...selectedServices, service];
    this.bookingState.setServices(next);
  }

  isSelected(id: string): boolean {
    return this.bookingState.services().some((service) => service.id === id);
  }

  protected readonly totalDurationLabel = computed(() =>
    formatDuration(this.bookingState.totalDurationMinutes())
  );

  protected durationLabel(min: number): string {
    return formatDuration(min);
  }

  protected readonly canContinue = computed(
    () => this.bookingState.branch() !== null && this.bookingState.services().length > 0
  );

  protected goNext(): void {
    void this.router.navigateByUrl('/booking/barber');
  }

  protected readonly formatDuration = formatDuration;
}
