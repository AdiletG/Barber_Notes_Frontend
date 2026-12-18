import { Component, computed, inject } from '@angular/core';
import { TokenStoreService } from '../../core/auth/token-store.service';
import { AuthService } from '../../core/auth/auth.service';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MENU_ITEMS } from './menu-items';
import { finalize } from 'rxjs';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-shell',
  styleUrl: './shell.scss',
  templateUrl: './shell.html',
})
export class Shell {
  private readonly tokenService = inject(TokenStoreService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly menu = computed(() => {
    const role = this.tokenService.claims()?.role;

    if (!role) {
      return [];
    }

    return MENU_ITEMS.filter((item) => item.roles.includes(role));
  });

  logout() {
    this.authService
      .logout()
      .pipe(
        finalize(() => {
          void this.router.navigateByUrl('/login');
        })
      )
      .subscribe({
        error: () => undefined,
      });
  }
}
