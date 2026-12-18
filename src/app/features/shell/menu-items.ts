import { UserRole } from '../../core/models/enums';

interface MenuItem {
  title: string;
  path: string;
  roles: readonly UserRole[];
}

export const MENU_ITEMS: readonly MenuItem[] = [
  {
    title: 'Записи',
    path: '/appointments',
    roles: ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'],
  },
  {
    title: 'Смены',
    path: '/shifts',
    roles: ['BARBER', 'BRANCH_ADMIN'],
  },
  {
    title: 'Сотрудники',
    path: '/employees',
    roles: ['BRANCH_ADMIN', 'SUPER_ADMIN'],
  },
  {
    title: 'Филиалы',
    path: '/branches',
    roles: ['SUPER_ADMIN'],
  },
];
