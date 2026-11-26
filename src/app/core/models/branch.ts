import {Enums} from './enums';

export interface Branch {
  id: string;
  name: string;
  address: string;
  openTime: string;
  closeTime: string;
  workplaceCount: number;
  status: Enums['Status'];
}
