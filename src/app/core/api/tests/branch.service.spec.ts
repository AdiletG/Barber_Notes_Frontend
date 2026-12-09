import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { Branch } from '../../models/branch';
import { PageResponse } from '../../models/page-response';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { BranchService } from '../branch.service';

const BRANCHES_URL = `${environment.apiUrl}/api/v1/branches`;

const branch: Branch = {
  id: 'branch-1',
  name: 'Центр',
  address: 'ул. Чуй, 1',
  openTime: '10:00:00',
  closeTime: '20:00:00',
  workplaceCount: 3,
  status: 'ACTIVE',
};

const page: PageResponse<Branch> = {
  content: [branch],
  page: 0,
  size: 100,
  totalElements: 1,
  totalPages: 1,
};

describe('BranchService', () => {
  let service: BranchService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(BranchService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('getActiveBranches должен запрашивать активные филиалы с size=100', () => {
    service.getActiveBranches().subscribe();

    const request = httpTestingController.expectOne(
      (req) => req.url === BRANCHES_URL && req.method === 'GET'
    );

    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.get('size')).toBe('100');
    expect(request.request.withCredentials).toBe(false);

    request.flush(page);
  });

  it('getActiveBranches должен отдавать страницу филиалов из ответа сервера', () => {
    let result: PageResponse<Branch> | undefined;

    service.getActiveBranches().subscribe((response) => (result = response));
    httpTestingController.expectOne((req) => req.url === BRANCHES_URL).flush(page);

    expect(result).toEqual(page);
    expect(result?.content[0].name).toBe('Центр');
  });

  it('getActiveBranches должен пробрасывать ошибку сервера', () => {
    let status: number | undefined;

    service.getActiveBranches().subscribe({
      error: (error: HttpErrorResponse) => (status = error.status),
    });
    httpTestingController
      .expectOne((req) => req.url === BRANCHES_URL)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
  });
});
