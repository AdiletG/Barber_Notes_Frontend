import { Injectable, signal } from '@angular/core';
import { Branch } from '../../core/models/branch';
import { CatalogService } from '../../core/models/catalog-service';
import { Barber } from '../../core/models/barber';

@Injectable({
  providedIn: 'root',
})
export class BookingStateService {
  private readonly branch = signal<Branch | null>(null);
  private readonly services = signal<CatalogService[]>([]);
  private readonly barber = signal<Barber | null>(null);
  private readonly date = signal<string | null>(null);
  private readonly slotTime = signal<string | null>(null);
  private readonly customerName = signal<string>('');
  private readonly customerPhone = signal<string>('');

  setBranch(newBranch: Branch): void {
    if (!(newBranch.id === this.branch()?.id)) {
      this.branch.set(newBranch);
      this.services.set([]);
      this.barber.set(null);
      this.date.set(null);
      this.slotTime.set(null);
      return;
    }
  }

  setServices(newServices: CatalogService[]): boolean {
    if (newServices.length > 5) {
      return false;
    }

    const serviceIds = newServices.map((service) => service.id);

    const hasDuplicates = serviceIds.some((id, index) => serviceIds.indexOf(id) !== index);

    if (hasDuplicates) {
      return false;
    }

    const currentServices = this.services();

    const isSameServices =
      currentServices.length === newServices.length &&
      newServices.every((newService) =>
        currentServices.some((currentService) => currentService.id === newService.id)
      );

    if (isSameServices) {
      return true;
    }

    this.services.set(newServices);
    this.barber.set(null);
    this.slotTime.set(null);
    return true;
  }

  setBarber(newBarber: Barber): void {
    if (newBarber.id !== this.barber()?.id) {
      this.barber.set(newBarber);
      this.slotTime.set(null);
      return;
    }
  }

  setDate(newDate: string): void {
    this.date.set(newDate);
  }

  setSlot(newSlot: string): void {
    this.slotTime.set(newSlot);
  }

  setCustomer(newCustomerName: string, newCustomerPhone: string): void {
    this.customerName.set(newCustomerName);
    this.customerPhone.set(newCustomerPhone);
  }

  reset(): void {
    this.services.set([]);
    this.barber.set(null);
    this.date.set(null);
    this.slotTime.set(null);
    this.customerName.set('');
    this.customerPhone.set('');
  }
}
