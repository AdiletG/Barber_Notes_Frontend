import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Barber } from '../../core/models/barber';
import { Branch } from '../../core/models/branch';
import { CatalogService } from '../../core/models/catalog-service';
import { BookingStateService } from './booking-state.service';

const branchA: Branch = {
  id: 'branch-1',
  name: 'Центр',
  address: 'ул. Чуй, 1',
  openTime: '10:00:00',
  closeTime: '20:00:00',
  workplaceCount: 3,
  status: 'ACTIVE',
};

const branchB: Branch = { ...branchA, id: 'branch-2', name: 'Восток' };

const barberA: Barber = {
  id: 'barber-1',
  branchId: 'branch-1',
  firstName: 'Азамат',
  lastName: 'Иса',
  experienceYears: 5,
  status: 'ACTIVE',
};

const barberB: Barber = { ...barberA, id: 'barber-2', firstName: 'Бекзат' };

function makeService(id: string, price: number, durationMinutes: number): CatalogService {
  return {
    id,
    categoryId: 'category-1',
    name: `Услуга ${id}`,
    description: null,
    price,
    durationMinutes,
    status: 'ACTIVE',
  };
}

const haircut = makeService('service-1', 800, 30);
const beard = makeService('service-2', 500, 20);

describe('BookingStateService', () => {
  let state: BookingStateService;

  // Заполняет все шаги, чтобы проверять, что именно сбрасывается
  function fillAll(): void {
    state.setBranch(branchA);
    state.setServices([haircut]);
    state.setBarber(barberA);
    state.setDate('2027-01-10');
    state.setSlot('14:00');
    state.setCustomer('Иван', '996700123456');
  }

  beforeEach(() => {
    state = TestBed.inject(BookingStateService);
  });

  it('в начале всё пусто', () => {
    expect(state.branch()).toBeNull();
    expect(state.services()).toEqual([]);
    expect(state.barber()).toBeNull();
    expect(state.date()).toBeNull();
    expect(state.slotTime()).toBeNull();
    expect(state.customerName()).toBe('');
    expect(state.customerPhone()).toBe('');
  });

  describe('setBranch', () => {
    it('запоминает филиал', () => {
      state.setBranch(branchA);

      expect(state.branch()).toEqual(branchA);
    });

    it('другой филиал сбрасывает услуги, барбера, дату и слот', () => {
      fillAll();

      state.setBranch(branchB);

      expect(state.branch()).toEqual(branchB);
      expect(state.services()).toEqual([]);
      expect(state.barber()).toBeNull();
      expect(state.date()).toBeNull();
      expect(state.slotTime()).toBeNull();
    });

    it('тот же филиал ничего не сбрасывает', () => {
      fillAll();

      state.setBranch(branchA);

      expect(state.services()).toEqual([haircut]);
      expect(state.barber()).toEqual(barberA);
      expect(state.date()).toBe('2027-01-10');
      expect(state.slotTime()).toBe('14:00');
    });
  });

  describe('setServices', () => {
    it('принимает список и возвращает true', () => {
      const result = state.setServices([haircut, beard]);

      expect(result).toBe(true);
      expect(state.services()).toEqual([haircut, beard]);
    });

    it('шесть услуг не принимает: false, состояние не меняется', () => {
      fillAll();
      const six = Array.from({ length: 6 }, (_, i) => makeService(`s-${i}`, 100, 10));

      const result = state.setServices(six);

      expect(result).toBe(false);
      expect(state.services()).toEqual([haircut]);
      expect(state.barber()).toEqual(barberA);
      expect(state.slotTime()).toBe('14:00');
    });

    it('дубликаты не принимает: false, состояние не меняется', () => {
      fillAll();

      const result = state.setServices([beard, beard]);

      expect(result).toBe(false);
      expect(state.services()).toEqual([haircut]);
      expect(state.barber()).toEqual(barberA);
    });

    it('тот же набор в другом порядке ничего не сбрасывает', () => {
      state.setServices([haircut, beard]);
      state.setBarber(barberA);
      state.setSlot('14:00');

      const result = state.setServices([beard, haircut]);

      expect(result).toBe(true);
      expect(state.barber()).toEqual(barberA);
      expect(state.slotTime()).toBe('14:00');
    });

    it('другой набор сбрасывает барбера и слот, дату оставляет', () => {
      fillAll();

      const result = state.setServices([haircut, beard]);

      expect(result).toBe(true);
      expect(state.barber()).toBeNull();
      expect(state.slotTime()).toBeNull();
      expect(state.date()).toBe('2027-01-10');
    });

    it('пустой список допустим и тоже сбрасывает барбера и слот', () => {
      fillAll();

      const result = state.setServices([]);

      expect(result).toBe(true);
      expect(state.services()).toEqual([]);
      expect(state.barber()).toBeNull();
      expect(state.slotTime()).toBeNull();
    });
  });

  describe('расчётные значения', () => {
    it('для пустого списка: ноль услуг, сумма и длительность ноль, добавить можно', () => {
      expect(state.servicesCount()).toBe(0);
      expect(state.totalPrice()).toBe(0);
      expect(state.totalDurationMinutes()).toBe(0);
      expect(state.canAddMoreServices()).toBe(true);
    });

    it('считает число услуг и можно ли добавить ещё: при 4 можно, при 5 нельзя', () => {
      const four = Array.from({ length: 4 }, (_, i) => makeService(`s-${i}`, 100, 10));
      state.setServices(four);

      expect(state.servicesCount()).toBe(4);
      expect(state.canAddMoreServices()).toBe(true);

      state.setServices([...four, makeService('s-4', 100, 10)]);

      expect(state.servicesCount()).toBe(5);
      expect(state.canAddMoreServices()).toBe(false);
    });

    it('считает общую цену и длительность', () => {
      state.setServices([haircut, beard]);

      expect(state.totalPrice()).toBe(1300);
      expect(state.totalDurationMinutes()).toBe(50);
    });
  });

  describe('setBarber', () => {
    it('другой барбер сбрасывает слот, дату оставляет', () => {
      fillAll();

      state.setBarber(barberB);

      expect(state.barber()).toEqual(barberB);
      expect(state.slotTime()).toBeNull();
      expect(state.date()).toBe('2027-01-10');
    });

    it('тот же барбер ничего не сбрасывает', () => {
      fillAll();

      state.setBarber(barberA);

      expect(state.slotTime()).toBe('14:00');
    });
  });

  describe('setDate', () => {
    it('другая дата сбрасывает слот', () => {
      fillAll();

      state.setDate('2027-01-11');

      expect(state.date()).toBe('2027-01-11');
      expect(state.slotTime()).toBeNull();
    });

    it('та же дата слот не сбрасывает', () => {
      fillAll();

      state.setDate('2027-01-10');

      expect(state.slotTime()).toBe('14:00');
    });
  });

  it('setSlot запоминает время', () => {
    state.setSlot('15:30');

    expect(state.slotTime()).toBe('15:30');
  });

  it('setCustomer запоминает имя и телефон и ничего другого не трогает', () => {
    fillAll();

    state.setCustomer('Нурбек', '0700111222');

    expect(state.customerName()).toBe('Нурбек');
    expect(state.customerPhone()).toBe('0700111222');
    expect(state.barber()).toEqual(barberA);
    expect(state.slotTime()).toBe('14:00');
  });

  it('reset очищает всё, включая филиал', () => {
    fillAll();

    state.reset();

    expect(state.branch()).toBeNull();
    expect(state.services()).toEqual([]);
    expect(state.barber()).toBeNull();
    expect(state.date()).toBeNull();
    expect(state.slotTime()).toBeNull();
    expect(state.customerName()).toBe('');
    expect(state.customerPhone()).toBe('');
  });
});
