/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Loanly',
  storagePrefix: 'loan-calculator',
  databaseName: 'loan-calculator.db',
  accent: {
    light: '#2563EB',
    lightSoft: '#DBEAFE',
    dark: '#93C5FD',
    darkSoft: '#172A4D',
  },
} as const;
