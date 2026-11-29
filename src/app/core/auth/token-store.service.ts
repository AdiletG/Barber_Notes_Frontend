import { Injectable, signal, computed } from '@angular/core';
import { readJwtClaims } from './jwt-claims';

@Injectable({
  providedIn: 'root',
})
export class TokenStoreService {
  private readonly tokenSignal = signal<string | null>(null);

  readonly token = this.tokenSignal.asReadonly();

  readonly hasToken = computed(() => !!this.token());

  readonly claims = computed(() => readJwtClaims(this.token()));

  setToken(rawToken: string): void {
    this.tokenSignal.set(rawToken);
  }

  clearToken(): void {
    this.tokenSignal.set(null);
  }
}
