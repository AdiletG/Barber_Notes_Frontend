import {Enums} from './enums';

export interface Appointment {
  id: string;
  appointmentNumber: number;
  customerId: string;
  barberId: string;
  branchId: string;
  appointmentDate: string;
  startTime: string;
  totalDurationMinutes: number;
  totalPrice: number;
  status: Enums['AppointmentStatus'];
  source: Enums['AppointmentSource'];
}

export interface CreateAppointmentRequest {
  customerPhoneNumber: string;
  customerName: number;
  barberId: string;
  branchId: string;
  appointmentDate: string;
  startTime: string;
  serviceIds: string[];
}
