import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let snackBar: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    snackBar = { open: vi.fn() };

    TestBed.configureTestingModule({
      providers: [{ provide: MatSnackBar, useValue: snackBar }],
    });

    service = TestBed.inject(NotificationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it.each([
    ['success', 'snackbar-success'],
    ['error', 'snackbar-error'],
    ['info', 'snackbar-info'],
    ['warning', 'snackbar-warning'],
  ] as const)('%s должен показывать сообщение с классом %s', (method, panelClass) => {
    service[method]('Текст сообщения');

    expect(snackBar.open).toHaveBeenCalledTimes(1);
    expect(snackBar.open).toHaveBeenCalledWith(
      'Текст сообщения',
      'Закрыть',
      expect.objectContaining({ duration: 5000, panelClass })
    );
  });
});
