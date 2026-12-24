export const peso = (amount: number) => `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 0 })}`
