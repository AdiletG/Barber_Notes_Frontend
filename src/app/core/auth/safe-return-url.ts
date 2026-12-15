export function safeReturnUrl(value: string | null): string {
  if (!value) {
    return '/';
  }

  if (
    value.startsWith('/') &&
    value[1] !== '/' &&
    value[1] !== '\\' &&
    !value.startsWith('/login')
  ) {
    return value;
  }
  return '/';
}
