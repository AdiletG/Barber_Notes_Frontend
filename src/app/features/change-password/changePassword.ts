import {Component, inject, signal} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {AuthService} from '../../core/auth/auth.service';
import {Router} from '@angular/router';
import {PASSWORD_ERROR_TEXT, PASSWORD_PATTERN} from "../../core/validation/password-rules";
import {finalize} from "rxjs";
import {AppError} from "../../core/models/app-error";

@Component({
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  selector: 'app-change-password',
  styleUrl: './changePassword.scss.scss',
  templateUrl: './changePassword.html',
})

export class ChangePassword {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected form = new FormGroup({
    oldPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),

    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(PASSWORD_PATTERN)],
    }),

    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
  });

  protected isSubmitting = signal(false);
  protected errorMessage = signal<string | null>(null);

  protected readonly errorText = PASSWORD_ERROR_TEXT;

  protected submit() {
    if (this.isSubmitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { oldPassword, newPassword, confirmPassword } =
      this.form.getRawValue();

    if (newPassword !== confirmPassword) {
      this.errorMessage.set("Пароли не совподают");
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService
      .changePassword(oldPassword, newPassword)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        })
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl('/');
        },

        error: (error: AppError) => {
          if (error.status !== 401 && error.status !== 400) {
            return;
          }

          this.errorMessage.set(
            error.fieldErrors[0]?.message ?? error.message
          );
        }
      })
  };

  logout() {
    this.authService.logout();
    void this.router.navigateByUrl('/login');
  }
}
