/** Повертає номер у вигляді +380XXXXXXXXX або null, якщо це не український номер. */
export function parseUaPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let national = '';
  if (digits.length === 12 && digits.startsWith('380')) national = digits.slice(3);
  else if (digits.length === 10 && digits.startsWith('0')) national = digits.slice(1);
  else return null;
  if (!/^[3-9]\d{8}$/.test(national)) return null;
  return `+380${national}`;
}

export function isValidName(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  return /^[\p{L}][\p{L}\s'’`-]{1,59}$/u.test(trimmed);
}
