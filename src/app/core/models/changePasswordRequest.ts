import { AppointmentStatus, AppointmentSource } from './enums';

export interface ChangePasswordRequest {
  id: string;
  appointmentNumber: number;
  customerId: string;
  barberId: string;
  branchId: string;
  appointmentDate: string;
  startTime: string;
  totalDurationMinutes: number;
  totalPrice: number;
  status: AppointmentStatus;
  source: AppointmentSource;
}

export interface CreateAppointmentRequest {
  customerPhoneNumber: string;
  customerName: string;
  barberId: string;
  branchId: string;
  appointmentDate: string;
  startTime: string;
  serviceIds: string[];
}
