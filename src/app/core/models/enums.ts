export interface Status {
  Status: 'ACTIVE' | 'INACTIVE';
}

export interface AppointmentStatus {
  AppointmentStatus: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
}

export interface AppointmentSource {
  AppointmentSource: 'ONLINE' | 'ADMIN' | 'TELEGRAM';
}
