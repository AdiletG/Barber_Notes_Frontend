export const PASSWORD_PATTERN =
  /^(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/;

export const PASSWORD_ERROR_TEXT =
  'Минимум 8 символов, хотя бы одна заглавная латинская буква и одна цифра' as const;
