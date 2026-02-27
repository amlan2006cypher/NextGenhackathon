export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  merchant?: string;
}

// Cleared for "Fresh Start" as requested.
// The app now uses Firestore for persistent data storage.
export const INITIAL_TRANSACTIONS: Transaction[] = [];

export const BUDGET_LIMITS: Record<string, number> = {
  'Groceries': 15000,
  'Dining Out': 10000,
  'Rent/Mortgage': 25000,
  'Transportation': 5000,
  'Subscriptions': 2000,
  'Shopping': 8000,
  'Entertainment': 4000,
};