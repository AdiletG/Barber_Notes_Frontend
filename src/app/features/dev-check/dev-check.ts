import {Component, inject, signal} from '@angular/core';
import {BranchService} from '../../core/api/branch.service';
import {AuthService} from '../../core/auth/auth.service';
import {TokenStoreService} from '../../core/auth/token-store.service';
import {Branch} from '../../core/models/branch';
import {AppError} from '../../core/models/app-error';

@Component({
  imports: [],
  selector: 'app-dev-check',
  styleUrl: './dev-check.css',
  templateUrl: './dev-check.html',
})
export class DevCheck {
  protected readonly branchService = inject(BranchService);
  protected readonly authService = inject(AuthService);
  protected readonly tokenStoreService = inject(TokenStoreService);

  readonly claims = this.authService.claims;
  readonly hasToken = this.tokenStoreService.hasToken;

  readonly branches = signal<Branch[]>([]);
  readonly log = signal<string[]>([]);

  loadBranches(){
    this.branchService.getActiveBranches().subscribe({
      next: (page) => {
        this.branches.set(page.content);

       this.addLog(
         `Загружено ${page.content.length} из ${page.totalElements}`,
       )
      },

      error: (error: unknown) => {
        this.addLog(
          `Ошибка загрузки филиалов: ${this.describeError(error)}`
        );
      }
    });
  }

  login(phone: string, password: string){
    this.authService.login(phone, password).subscribe({
      next: () => {
        const role = this.claims()?.role ?? 'Гость';
        this.addLog(
          `Вход успех, роль ${role}`
        );
      },

      error: (error: unknown) => {
        this.addLog(
          `Ошибка входа: ${this.describeError(error)}`
        );
      }
    });
  }

  refresh(){
    this.authService.refresh().subscribe({
      next: () => {
        this.addLog('Refresh: успех');
      },

      error: (error: unknown) => {
        this.addLog(
          `Ошибка refresh: ${this.describeError(error)}`
        )
      }
    });
  }

  refreshTwice(): void {
    this.refresh();
    this.refresh();
  }

  logout(){
    this.authService.logout().subscribe({
      next: () => {
        this.addLog('Выход: успех');
      },

      error: (error: unknown) => {
        this.addLog(
          `Ошибка выхода: ${this.describeError(error)}`
        );
      }
    });
  }

  private addLog(message: string){
   this.log.update(currentLog => [
     `${new Date().toLocaleTimeString()} = ${message}`,
     ...currentLog
   ]);
  }

  private describeError(error: unknown): string {
    if(typeof error === 'object' &&
        error !== null &&
      'status' in error &&
      'error' in error
    ){
      const appError = error as AppError;

      const retryAfter = appError.retryAfterSeconds !== undefined
      ? `, повторить через ${appError.retryAfterSeconds} сек.`
      : ``;

      return `Статус: ${appError.status}, ошибка: ${appError.error} сообщение: ${appError.message}${retryAfter}`;
    }

    return 'Неизвестная ошибка';
  }

}
