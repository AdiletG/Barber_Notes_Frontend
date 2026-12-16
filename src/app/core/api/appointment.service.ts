import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Appointment } from '../models/appointment';
import { PageResponse } from '../models/page-response';
import { Observable } from 'rxjs';
import { CATALOG_PAGE_SIZE, QUERY_PARAMS } from './query-params';
import { environment } from '../../../environments/environment';
import { API_PATHS } from './api-paths';

@Injectable({
  providedIn: 'root',
})
export class AppointmentService {
  private readonly http = inject(HttpClient);

  getAppointments(): Observable<PageResponse<Appointment>> {
    const params = new HttpParams().set(QUERY_PARAMS.size, CATALOG_PAGE_SIZE);

    return this.http.get<PageResponse<Appointment>>(
      environment.apiUrl + API_PATHS.appointments,
      {
        params,
      }
    );
  }
}
