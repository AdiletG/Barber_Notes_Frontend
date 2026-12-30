import { computed, Injectable, signal } from '@angular/core';
import { Branch } from '../../core/models/branch';
import { CatalogService } from '../../core/models/catalog-service';
import { Barber } from '../../core/models/barber';

@Injectable({
  providedIn: 'root',
})
export class BookingStateService {
  private readonly _branch = signal<Branch | null>(null);
  private readonly _services = signal<CatalogService[]>([]);
  private readonly _barber = signal<Barber | null>(null);
  private readonly _date = signal<string | null>(null);
  private readonly _slotTime = signal<string | null>(null);
  private readonly _customerName = signal<string>('');
  private readonly _customerPhone = signal<string>('');

  private readonly MAX_SERVICES = 5;
  // Публичное чтение
  readonly branch = this._branch.asReadonly();
  readonly services = this._services.asReadonly();
  readonly barber = this._barber.asReadonly();
  readonly date = this._date.asReadonly();
  readonly slotTime = this._slotTime.asReadonly();
  readonly customerName = this._customerName.asReadonly();
  readonly customerPhone = this._customerPhone.asReadonly();

  readonly servicesCount = computed(() => this._services().length);

  readonly canAddMoreServices = computed(() => this.servicesCount() < this.MAX_SERVICES);

  readonly totalPrice = computed(() =>
    this._services().reduce((total, service) => total + service.price, 0)
  );

  readonly totalDurationMinutes = computed(() =>
    this._services().reduce((total, service) => total + service.durationMinutes, 0)
  );

  setBranch(newBranch: Branch): void {
    if (newBranch.id !== this._branch()?.id) {
      this._branch.set(newBranch);
      this._services.set([]);
      this._barber.set(null);
      this._date.set(null);
      this._slotTime.set(null);
    }
  }

  setServices(newServices: CatalogService[]): boolean {
    if (newServices.length > this.MAX_SERVICES) {
      return false;
    }

    const serviceIds = newServices.map((service) => service.id);

    const hasDuplicates = serviceIds.some((id, index) => serviceIds.indexOf(id) !== index);

    if (hasDuplicates) {
      return false;
    }

    const currentServices = this._services();

    const isSameServices =
      currentServices.length === newServices.length &&
      newServices.every((newService) =>
        currentServices.some((currentService) => currentService.id === newService.id)
      );

    if (isSameServices) {
      return true;
    }

    this._services.set(newServices);
    this._barber.set(null);
    this._slotTime.set(null);
    return true;
  }

  setBarber(newBarber: Barber): void {
    if (newBarber.id !== this._barber()?.id) {
      this._barber.set(newBarber);
      this._slotTime.set(null);
    }
  }

  setDate(newDate: string): void {
    if (this._date() !== newDate) {
      this._date.set(newDate);
      this._slotTime.set(null);
    }
  }

  setSlot(newSlot: string): void {
    this._slotTime.set(newSlot);
  }

  setCustomer(newCustomerName: string, newCustomerPhone: string): void {
    this._customerName.set(newCustomerName);
    this._customerPhone.set(newCustomerPhone);
  }

  reset(): void {
    this._services.set([]);
    this._barber.set(null);
    this._branch.set(null);
    this._date.set(null);
    this._slotTime.set(null);
    this._customerName.set('');
    this._customerPhone.set('');
  }
}
