import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../core/auth/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PHONE_ERROR_TEXT, PHONE_PATTERN } from '../../core/validation/phone-rules';
import { AppError } from '../../core/models/app-error';
import { safeReturnUrl } from '../../core/auth/safe-return-url';

@Component({
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected form = new FormGroup({
    phoneNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
    }),

    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  protected isSubmitting = signal(false);
  protected errorMessage = signal<string | null>(null);

  protected readonly errorText = PHONE_ERROR_TEXT;

  protected submit() {
    if (this.isSubmitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { phoneNumber, password } = this.form.getRawValue();
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService
      .login(phoneNumber, password)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        })
      )
      .subscribe({
        next: (response) => {
          if (response.mustChangePassword) {
            void this.router.navigateByUrl('/change-password');
            return;
          }

          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          const safeUrl = safeReturnUrl(returnUrl);

          void this.router.navigateByUrl(safeUrl);
        },

        error: (error: AppError) => {
          if (error.status !== 401 && error.status !== 400) {
            return;
          }

          this.errorMessage.set(error.fieldErrors[0]?.message ?? error.message);
        },
      });
  }
}
