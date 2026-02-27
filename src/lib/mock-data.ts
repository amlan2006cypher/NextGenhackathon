
export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  merchant?: string;
}

export const INITIAL_TRANSACTIONS: Transaction[] = [
  // Current Month: May 2024
  { id: '1', amount: 3500.00, category: 'Groceries', description: 'Weekly grocery run', date: '2024-05-15T10:00:00Z', merchant: 'BigBasket' },
  { id: '2', amount: 450.00, category: 'Dining Out', description: 'Coffee with friends', date: '2024-05-16T14:30:00Z', merchant: 'Blue Tokai' },
  { id: '3', amount: 25000.00, category: 'Rent/Mortgage', description: 'Monthly rent', date: '2024-05-01T09:00:00Z' },
  { id: '4', amount: 4500.00, category: 'Transportation', description: 'Petrol refill', date: '2024-05-18T16:45:00Z', merchant: 'HPCL' },
  { id: '5', amount: 649.00, category: 'Subscriptions', description: 'Streaming service', date: '2024-05-10T11:00:00Z', merchant: 'Netflix' },
  { id: '6', amount: 3200.00, category: 'Dining Out', description: 'Family dinner', date: '2024-05-20T19:30:00Z', merchant: 'Barbeque Nation' },
  { id: '7', amount: 12000.00, category: 'Shopping', description: 'Electronics', date: '2024-05-22T12:00:00Z', merchant: 'Reliance Digital' },
  { id: '8', amount: 1500.00, category: 'Entertainment', description: 'Movie tickets', date: '2024-05-23T20:00:00Z', merchant: 'PVR' },

  // Previous Month: April 2024 (for comparison)
  { id: 'p1', amount: 12000.00, category: 'Groceries', description: 'April Groceries Total', date: '2024-04-30T23:59:59Z' },
  { id: 'p2', amount: 8000.00, category: 'Dining Out', description: 'April Dining Total', date: '2024-04-30T23:59:59Z' },
  { id: 'p3', amount: 25000.00, category: 'Rent/Mortgage', description: 'April Rent', date: '2024-04-01T09:00:00Z' },
  { id: 'p4', amount: 4000.00, category: 'Transportation', description: 'April Transport Total', date: '2024-04-30T23:59:59Z' },
  { id: 'p5', amount: 5000.00, category: 'Shopping', description: 'April Shopping Total', date: '2024-04-30T23:59:59Z' },
];

export const BUDGET_LIMITS: Record<string, number> = {
  'Groceries': 15000,
  'Dining Out': 10000,
  'Rent/Mortgage': 25000,
  'Transportation': 5000,
  'Subscriptions': 2000,
  'Shopping': 8000,
  'Entertainment': 4000,
};
