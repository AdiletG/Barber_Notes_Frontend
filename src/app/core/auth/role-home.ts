import { UserRole } from '../models/enums';

export const ROLE_HOME_ROUTES: Partial<Record<UserRole, string>> = {
  BARBER: '/appointments',
  BRANCH_ADMIN: '/appointments',
  SUPER_ADMIN: '/branches',
} as const;
