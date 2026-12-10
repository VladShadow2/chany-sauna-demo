export function formatMoney(amount: number): string {
  return `${new Intl.NumberFormat('uk-UA').format(amount)} грн`;
}

export function guestsLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} гість`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} гості`;
  return `${count} гостей`;
}

export function hoursLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} година`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} години`;
  return `${count} годин`;
}
