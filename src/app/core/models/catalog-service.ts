import {Enums} from './enums';

export interface CatalogService {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  status: Enums['Status'];
}
