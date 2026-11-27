import type { UserRole } from '../models/enums';

export interface JwtClaims {
  role: UserRole;
  mustChangePassword: boolean;
  branchId?: string;
  barberId?: string;
}

export function readJwtClaims(token: string | null): JwtClaims | null {
  if (!token?.trim()) {
    return null;
  }

  const tokens: string[] = token.split('.');
  if (tokens.length !== 3) {
    return null;
  }

  let payload = tokens[1];
  payload = payload.replace(/-/g, '+').replace(/_/g, '/');
  payload = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=');

  let result: unknown;
  try {
    const binaryString = atob(payload);

    const bytes = Uint8Array.from(binaryString, (char) => char.charCodeAt(0));

    const text = new TextDecoder().decode(bytes);

    result = JSON.parse(text);
  } catch {
    return null;
  }

  if (typeof result !== 'object' || result === null) {
    return null;
  }
  const KNOWN_ROLES: readonly string[] = ['CUSTOMER', 'BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'];

  if (
    !('role' in result) ||
    typeof result.role !== 'string' ||
    !KNOWN_ROLES.includes(result.role)
  ) {
    return null;
  }

  if (!('mustChangePassword' in result) || typeof result.mustChangePassword !== 'boolean') {
    return null;
  }

  const branchId =
    'branchId' in result && typeof result.branchId === 'string' ? result.branchId : undefined;

  const barberId =
    'barberId' in result && typeof result.barberId === 'string' ? result.barberId : undefined;

  return {
    role: result.role as JwtClaims['role'],
    mustChangePassword: result.mustChangePassword,
    branchId: branchId,
    barberId: barberId,
  };
}
