import {Enums} from './enums';

export interface ServiceCategory {
  id: string;
  name: string;
  description: string | null;
  status: Enums['Status'];
}
