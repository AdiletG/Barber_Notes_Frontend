import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PageResponse } from '../models/page-response';
import { Branch } from '../models/branch';
import { CATALOG_PAGE_SIZE, QUERY_PARAMS } from './query-params';
import { environment } from '../../../environments/environment';
import { API_PATHS } from './api-paths';

@Injectable({
  providedIn: 'root',
})
export class BranchService {
  private readonly http = inject(HttpClient);

  getActiveBranches(): Observable<PageResponse<Branch>> {
    const params = new HttpParams()
      .set(QUERY_PARAMS.status, 'ACTIVE')
      .set(QUERY_PARAMS.size, CATALOG_PAGE_SIZE);

    return this.http.get<PageResponse<Branch>>(environment.apiUrl + API_PATHS.branches, { params });
  }
}
