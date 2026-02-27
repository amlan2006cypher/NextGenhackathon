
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
  { id: '1', amount: 45.50, category: 'Groceries', description: 'Weekly grocery run', date: '2024-05-15T10:00:00Z', merchant: 'Whole Foods' },
  { id: '2', amount: 12.00, category: 'Dining Out', description: 'Coffee with friends', date: '2024-05-16T14:30:00Z', merchant: 'Starbucks' },
  { id: '3', amount: 1200.00, category: 'Rent/Mortgage', description: 'Monthly rent', date: '2024-05-01T09:00:00Z' },
  { id: '4', amount: 65.00, category: 'Transportation', description: 'Gas refill', date: '2024-05-18T16:45:00Z', merchant: 'Shell' },
  { id: '5', amount: 15.99, category: 'Subscriptions', description: 'Streaming service', date: '2024-05-10T11:00:00Z', merchant: 'Netflix' },
  { id: '6', amount: 145.20, category: 'Dining Out', description: 'Large dinner party', date: '2024-05-20T19:30:00Z', merchant: 'Italian Bistro' },
  { id: '7', amount: 350.00, category: 'Shopping', description: 'Gadget upgrades', date: '2024-05-22T12:00:00Z', merchant: 'Best Buy' },
  { id: '8', amount: 80.00, category: 'Entertainment', description: 'Concert tickets', date: '2024-05-23T20:00:00Z', merchant: 'Ticketmaster' },

  // Previous Month: April 2024 (for comparison)
  { id: 'p1', amount: 380.00, category: 'Groceries', description: 'April Groceries Total', date: '2024-04-30T23:59:59Z' },
  { id: 'p2', amount: 150.00, category: 'Dining Out', description: 'April Dining Total', date: '2024-04-30T23:59:59Z' },
  { id: 'p3', amount: 1200.00, category: 'Rent/Mortgage', description: 'April Rent', date: '2024-04-01T09:00:00Z' },
  { id: 'p4', amount: 120.00, category: 'Transportation', description: 'April Transport Total', date: '2024-04-30T23:59:59Z' },
  { id: 'p5', amount: 50.00, category: 'Shopping', description: 'April Shopping Total', date: '2024-04-30T23:59:59Z' },
];

export const BUDGET_LIMITS: Record<string, number> = {
  'Groceries': 400,
  'Dining Out': 200,
  'Rent/Mortgage': 1200,
  'Transportation': 150,
  'Subscriptions': 50,
  'Shopping': 100,
  'Entertainment': 100,
};
