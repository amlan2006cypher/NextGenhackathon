
export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  merchant?: string;
}

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: '1', amount: 45.50, category: 'Groceries', description: 'Weekly grocery run', date: '2024-05-15T10:00:00Z', merchant: 'Whole Foods' },
  { id: '2', amount: 12.00, category: 'Dining Out', description: 'Coffee with friends', date: '2024-05-16T14:30:00Z', merchant: 'Starbucks' },
  { id: '3', amount: 1200.00, category: 'Rent/Mortgage', description: 'Monthly rent', date: '2024-05-01T09:00:00Z' },
  { id: '4', amount: 65.00, category: 'Transportation', description: 'Gas refill', date: '2024-05-18T16:45:00Z', merchant: 'Shell' },
  { id: '5', amount: 15.99, category: 'Subscriptions', description: 'Streaming service', date: '2024-05-10T11:00:00Z', merchant: 'Netflix' },
  { id: '6', amount: 85.20, category: 'Dining Out', description: 'Dinner date', date: '2024-05-20T19:30:00Z', merchant: 'Italian Bistro' },
  { id: '7', amount: 200.00, category: 'Shopping', description: 'New running shoes', date: '2024-05-22T12:00:00Z', merchant: 'Nike Store' },
  { id: '8', amount: 40.00, category: 'Entertainment', description: 'Movie tickets', date: '2024-05-23T20:00:00Z', merchant: 'AMC' },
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
