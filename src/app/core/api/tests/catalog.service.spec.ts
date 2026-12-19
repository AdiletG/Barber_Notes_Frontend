import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { Barber } from '../../models/barber';
import { CatalogService } from '../../models/catalog-service';
import { PageResponse } from '../../models/page-response';
import { ServiceCategory } from '../../models/service-category';
import { CatalogApiService } from '../catalog.api.service';
import { CATALOG_PAGE_SIZE, QUERY_PARAMS } from '../query-params';

const BARBERS_URL = `${environment.apiUrl}/api/v1/barbers`;
const SERVICES_URL = `${environment.apiUrl}/api/v1/services`;
const CATEGORIES_URL = `${environment.apiUrl}/api/v1/service-categories`;

function pageOf<T>(content: T[]): PageResponse<T> {
  return { content, page: 0, size: 100, totalElements: content.length, totalPages: 1 };
}

const barber: Barber = {
  id: 'barber-1',
  branchId: 'branch-1',
  firstName: 'Азамат',
  lastName: 'Иса',
  experienceYears: 5,
  status: 'ACTIVE',
};

const haircut: CatalogService = {
  id: 'service-1',
  categoryId: 'category-1',
  name: 'Стрижка',
  description: null,
  price: 800,
  durationMinutes: 45,
  status: 'ACTIVE',
};

const category: ServiceCategory = {
  id: 'category-1',
  name: 'Волосы',
  description: null,
  status: 'ACTIVE',
};

describe('QUERY_PARAMS', () => {
  it('имена параметров совпадают с контрактом сервера символ в символ', () => {
    expect(QUERY_PARAMS.status).toBe('status');
    expect(QUERY_PARAMS.size).toBe('size');
    expect(QUERY_PARAMS.branchId).toBe('branchId');
    expect(QUERY_PARAMS.barberId).toBe('barberId');
    expect(QUERY_PARAMS.serviceIds).toBe('serviceIds');
  });

  it('размер страницы каталога равен 100', () => {
    expect(CATALOG_PAGE_SIZE).toBe(100);
  });
});

describe('CatalogApiService', () => {
  let service: CatalogApiService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(CatalogApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  const paramNames = (request: { request: { params: { keys(): string[] } } }): string[] =>
    [...request.request.params.keys()].sort();

  describe('getBarbers', () => {
    it('без фильтров шлёт только status=ACTIVE и size=100', () => {
      service.getBarbers().subscribe();

      const request = httpTestingController.expectOne((req) => req.url === BARBERS_URL);

      expect(request.request.method).toBe('GET');
      expect(paramNames(request)).toEqual(['size', 'status']);
      expect(request.request.params.get('status')).toBe('ACTIVE');
      expect(request.request.params.get('size')).toBe('100');
      expect(request.request.withCredentials).toBe(false);

      request.flush(pageOf([barber]));
    });

    it('с филиалом добавляет branchId', () => {
      service.getBarbers('branch-1').subscribe();

      const request = httpTestingController.expectOne((req) => req.url === BARBERS_URL);

      expect(paramNames(request)).toEqual(['branchId', 'size', 'status']);
      expect(request.request.params.get('branchId')).toBe('branch-1');

      request.flush(pageOf([barber]));
    });

    it('несколько услуг передаёт повторением serviceIds и не трогает status', () => {
      service.getBarbers('branch-1', ['service-1', 'service-2']).subscribe();

      const request = httpTestingController.expectOne((req) => req.url === BARBERS_URL);

      expect(request.request.params.getAll('serviceIds')).toEqual(['service-1', 'service-2']);
      expect(request.request.params.getAll('status')).toEqual(['ACTIVE']);
      expect(request.request.urlWithParams).toContain('serviceIds=service-1&serviceIds=service-2');
      expect(request.request.urlWithParams).not.toContain('service-1,service-2');

      request.flush(pageOf([barber]));
    });

    it('пустой список услуг параметр serviceIds не добавляет', () => {
      service.getBarbers('branch-1', []).subscribe();

      const request = httpTestingController.expectOne((req) => req.url === BARBERS_URL);

      expect(request.request.params.has('serviceIds')).toBe(false);

      request.flush(pageOf([]));
    });

    it('без филиала, но с услугами не шлёт branchId', () => {
      service.getBarbers(undefined, ['service-1']).subscribe();

      const request = httpTestingController.expectOne((req) => req.url === BARBERS_URL);

      expect(request.request.params.has('branchId')).toBe(false);
      expect(request.request.params.getAll('serviceIds')).toEqual(['service-1']);

      request.flush(pageOf([barber]));
    });

    it('отдаёт страницу из ответа сервера', () => {
      let result: PageResponse<Barber> | undefined;

      service.getBarbers().subscribe((response) => (result = response));
      httpTestingController.expectOne((req) => req.url === BARBERS_URL).flush(pageOf([barber]));

      expect(result?.content[0].firstName).toBe('Азамат');
    });

    it('пробрасывает ошибку сервера', () => {
      let status: number | undefined;

      service.getBarbers().subscribe({
        error: (error: HttpErrorResponse) => (status = error.status),
      });
      httpTestingController
        .expectOne((req) => req.url === BARBERS_URL)
        .flush({}, { status: 400, statusText: 'Bad Request' });

      expect(status).toBe(400);
    });
  });

  describe('getServicesByBranch', () => {
    it('шлёт ровно branchId и size=100', () => {
      service.getServicesByBranch('branch-1').subscribe();

      const request = httpTestingController.expectOne((req) => req.url === SERVICES_URL);

      expect(request.request.method).toBe('GET');
      expect(paramNames(request)).toEqual(['branchId', 'size']);
      expect(request.request.params.get('branchId')).toBe('branch-1');
      expect(request.request.params.get('size')).toBe('100');

      request.flush(pageOf([haircut]));
    });

    it('не шлёт status и barberId', () => {
      service.getServicesByBranch('branch-1').subscribe();

      const request = httpTestingController.expectOne((req) => req.url === SERVICES_URL);

      expect(request.request.params.has('status')).toBe(false);
      expect(request.request.params.has('barberId')).toBe(false);

      request.flush(pageOf([haircut]));
    });

    it('отдаёт услуги из ответа сервера', () => {
      let result: PageResponse<CatalogService> | undefined;

      service.getServicesByBranch('branch-1').subscribe((response) => (result = response));
      httpTestingController.expectOne((req) => req.url === SERVICES_URL).flush(pageOf([haircut]));

      expect(result?.content[0].price).toBe(800);
    });
  });

  describe('getServicesByBarber', () => {
    it('шлёт ровно barberId и size=100', () => {
      service.getServicesByBarber('barber-1').subscribe();

      const request = httpTestingController.expectOne((req) => req.url === SERVICES_URL);

      expect(request.request.method).toBe('GET');
      expect(paramNames(request)).toEqual(['barberId', 'size']);
      expect(request.request.params.get('barberId')).toBe('barber-1');
      expect(request.request.params.get('size')).toBe('100');

      request.flush(pageOf([haircut]));
    });

    it('не шлёт status и branchId', () => {
      service.getServicesByBarber('barber-1').subscribe();

      const request = httpTestingController.expectOne((req) => req.url === SERVICES_URL);

      expect(request.request.params.has('status')).toBe(false);
      expect(request.request.params.has('branchId')).toBe(false);

      request.flush(pageOf([haircut]));
    });
  });

  describe('getActiveCategories', () => {
    it('шлёт ровно status=ACTIVE и size=100', () => {
      service.getActiveCategories().subscribe();

      const request = httpTestingController.expectOne((req) => req.url === CATEGORIES_URL);

      expect(request.request.method).toBe('GET');
      expect(paramNames(request)).toEqual(['size', 'status']);
      expect(request.request.params.get('status')).toBe('ACTIVE');
      expect(request.request.params.get('size')).toBe('100');

      request.flush(pageOf([category]));
    });

    it('отдаёт категории из ответа сервера', () => {
      let result: PageResponse<ServiceCategory> | undefined;

      service.getActiveCategories().subscribe((response) => (result = response));
      httpTestingController
        .expectOne((req) => req.url === CATEGORIES_URL)
        .flush(pageOf([category]));

      expect(result?.content[0].name).toBe('Волосы');
    });
  });
});
