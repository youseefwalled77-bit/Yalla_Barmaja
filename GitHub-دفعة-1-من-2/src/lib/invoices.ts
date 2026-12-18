export function invoiceNumber(prefix: string, id: number, date: Date) {
  return `${prefix}-${date.getFullYear()}-${String(id).padStart(6, "0")}`;
}
