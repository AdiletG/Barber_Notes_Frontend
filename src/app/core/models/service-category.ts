import { Status } from './enums';

export interface ServiceCategory {
  id: string;
  name: string;
  description: string | null;
  status: Status;
}
