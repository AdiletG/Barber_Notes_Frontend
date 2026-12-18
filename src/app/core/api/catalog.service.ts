import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../models/page-response';
import { Barber } from '../models/barber';
import { HttpClient, HttpParams } from '@angular/common/http';
import { QUERY_PARAMS } from './query-params';
import { environment } from '../../../environments/environment';
import { API_PATHS } from './api-paths';
import { ServiceCategory } from '../models/service-category';

@Injectable({
  providedIn: 'root',
})
export class CatalogService {
  private readonly http = inject(HttpClient);

  getBarbers(branchId?: string, serviceIds?: string[]): Observable<PageResponse<Barber>> {
    let params = new HttpParams().set(QUERY_PARAMS.status, 'ACTIVE').set(QUERY_PARAMS.size, 10);

    if (branchId) {
      params = params.set(QUERY_PARAMS.branchId, branchId);
    }

    if (serviceIds?.length) {
      serviceIds.forEach((serviceId) => {
        params = params.append(QUERY_PARAMS.status, serviceId);
      });
    }

    return this.http.get<PageResponse<Barber>>(environment.apiUrl + API_PATHS.barbers, { params });
  }

  getBranchesService(branchId: string): Observable<PageResponse<CatalogService>> {
    let params = new HttpParams().set(QUERY_PARAMS.status, 'ACTIVE').set(QUERY_PARAMS.size, 10);

    if (branchId) {
      params = params.set(QUERY_PARAMS.branchId, branchId);
    }

    return this.http.get<PageResponse<CatalogService>>(environment.apiUrl + API_PATHS.services, {
      params,
    });
  }

  getBarberService(branchId?: string): Observable<PageResponse<CatalogService>> {
    let params = new HttpParams().set(QUERY_PARAMS.status, 'ACTIVE').set(QUERY_PARAMS.size, 10);

    if (branchId) {
      params = params.set(QUERY_PARAMS.branchId, branchId);
    }

    return this.http.get<PageResponse<CatalogService>>(environment.apiUrl + API_PATHS.services, {
      params,
    });
  }

  getCategories(): Observable<PageResponse<ServiceCategory>> {
    const params = new HttpParams().set(QUERY_PARAMS.status, 'ACTIVE').set(QUERY_PARAMS.size, 10);

    return this.http.get<PageResponse<ServiceCategory>>(environment.apiUrl + API_PATHS.categories, {
      params,
    });
  }
}
