import {Enums} from './enums';

export interface Barber {
  id: string;
  branchId: string;
  firstName: string;
  lastName: string;
  experienceYears: number;
  status: Enums['Status'];
}
