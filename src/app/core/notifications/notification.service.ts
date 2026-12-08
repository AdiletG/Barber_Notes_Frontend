import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

type NotificationKind = 'success' | 'error' | 'info' | 'warning';

const NOTIFICATION_DURATION = 5000;
const NOTIFICATION_ACTION = 'Закрыть';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  warning(message: string): void {
    this.show('warning', message);
  }

  private show(kind: NotificationKind, message: string): void {
    this.snackBar.open(message, NOTIFICATION_ACTION, {
      duration: NOTIFICATION_DURATION,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: `snackbar-${kind}`,
    });
  }
}
