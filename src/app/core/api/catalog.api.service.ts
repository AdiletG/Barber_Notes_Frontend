import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../models/page-response';
import { Barber } from '../models/barber';
import { HttpClient, HttpParams } from '@angular/common/http';
import { CATALOG_PAGE_SIZE, QUERY_PARAMS } from './query-params';
import { environment } from '../../../environments/environment';
import { API_PATHS } from './api-paths';
import { ServiceCategory } from '../models/service-category';
import { CatalogService } from '../models/catalog-service';

@Injectable({
  providedIn: 'root',
})
export class CatalogApiService {
  private readonly http = inject(HttpClient);

  getBarbers(branchId?: string, serviceIds?: string[]): Observable<PageResponse<Barber>> {
    let params = new HttpParams()
      .set(QUERY_PARAMS.status, 'ACTIVE')
      .set(QUERY_PARAMS.size, CATALOG_PAGE_SIZE);

    if (branchId) {
      params = params.set(QUERY_PARAMS.branchId, branchId);
    }

    if (serviceIds?.length) {
      serviceIds.forEach((serviceId) => {
        params = params.append(QUERY_PARAMS.serviceIds, serviceId);
      });
    }

    return this.http.get<PageResponse<Barber>>(environment.apiUrl + API_PATHS.barbers, { params });
  }

  getServicesByBranch(branchId: string): Observable<PageResponse<CatalogService>> {
    const params = new HttpParams()
      .set(QUERY_PARAMS.size, CATALOG_PAGE_SIZE)
      .set(QUERY_PARAMS.branchId, branchId);

    return this.http.get<PageResponse<CatalogService>>(environment.apiUrl + API_PATHS.services, {
      params,
    });
  }

  getServicesByBarber(barberId: string): Observable<PageResponse<CatalogService>> {
    const params = new HttpParams()
      .set(QUERY_PARAMS.size, CATALOG_PAGE_SIZE)
      .set(QUERY_PARAMS.barberId, barberId);

    return this.http.get<PageResponse<CatalogService>>(environment.apiUrl + API_PATHS.services, {
      params,
    });
  }

  getActiveCategories(): Observable<PageResponse<ServiceCategory>> {
    const params = new HttpParams()
      .set(QUERY_PARAMS.status, 'ACTIVE')
      .set(QUERY_PARAMS.size, CATALOG_PAGE_SIZE);

    return this.http.get<PageResponse<ServiceCategory>>(environment.apiUrl + API_PATHS.categories, {
      params,
    });
  }
}
