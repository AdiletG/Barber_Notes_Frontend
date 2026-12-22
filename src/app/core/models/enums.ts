import type { components } from '../api/generated/api-types';

export type Status =
  components['schemas']['StatusUpdateRequest']['status'];

export type AppointmentStatus =
  components['schemas']['AppointmentResponse']['status'];

export type AppointmentSource =
  components['schemas']['AppointmentResponse']['source'];

export type UserRole = 'CUSTOMER' | 'BARBER' | 'BRANCH_ADMIN' | 'SUPER_ADMIN';
