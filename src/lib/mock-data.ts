export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  merchant?: string;
}

export const PREDEFINED_CATEGORIES = [
  'Groceries',
  'Dining Out',
  'Utilities',
  'Rent/Mortgage',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Education',
  'Travel',
  'Insurance',
  'Salary/Income',
  'Investments',
  'Miscellaneous',
  'Personal Care',
  'Pet Supplies',
  'Home Maintenance',
  'Subscriptions',
  'Debt Payments',
  'Gifts/Donations'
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
