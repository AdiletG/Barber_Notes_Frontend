import { TestBed } from '@angular/core/testing';
import { Route, Router, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { routes } from './app.routes';
import { ROLE_HOME_ROUTES } from './core/auth/role-home';
import { MENU_ITEMS } from './features/shell/menu-items';

describe('маршруты кабинета', () => {
  const shell = routes.find((route) => route.path === '' && route.children) as Route;
  const pages = shell.children ?? [];

  function findPage(url: string): Route | undefined {
    return pages.find((page) => '/' + page.path === url);
  }

  function rolesOf(route: Route | undefined): string[] {
    return [...((route?.data?.['roles'] as string[] | undefined) ?? [])].sort();
  }

  it('роутер принимает конфигурацию маршрутов без ошибок', () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });

    expect(() => TestBed.inject(Router)).not.toThrow();
  });

  it('оболочка кабинета существует и открыта всем ролям персонала', () => {
    expect(shell).toBeDefined();
    expect(rolesOf(shell)).toEqual(['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN']);
  });

  it.each(Object.entries(ROLE_HOME_ROUTES) as [string, string][])(
    'стартовая страница роли %s (%s) существует и разрешена этой роли',
    (role, homePath) => {
      const page = findPage(homePath);

      expect(page).toBeDefined();
      expect(rolesOf(page)).toContain(role);
    }
  );

  it.each(MENU_ITEMS.map((item) => [item.path, item] as const))(
    'пункт меню %s ведёт на существующую страницу с теми же ролями',
    (path, item) => {
      const page = findPage(path);

      expect(page).toBeDefined();
      expect(rolesOf(page)).toEqual([...item.roles].sort());
    }
  );

  it('у каждой страницы кабинета есть защитник и список ролей', () => {
    const guarded = pages.filter((page) => page.path !== '');

    for (const page of guarded) {
      expect(page.canActivate?.length, page.path).toBeGreaterThan(0);
      expect(rolesOf(page).length, page.path).toBeGreaterThan(0);
    }
  });

  it('страница входа не закрыта защитником (иначе будет бесконечный редирект)', () => {
    const login = routes.find((route) => route.path === 'login');

    expect(login).toBeDefined();
    expect(login?.canActivate).toBeUndefined();
  });
});
