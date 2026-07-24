export interface Category {
  id: number;
  name: string;
  parent_id: number | null;
  icon: string;
  sort_order: number;
}

export interface CategoryWithChildren extends Category {
  children: Category[];
}

export interface Expense {
  id: number;
  amount: number;
  category_id: number;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseWithCategory extends Expense {
  category_name: string;
  category_icon: string;
  parent_category_name: string;
}

export interface AddExpenseInput {
  amount: number;
  category_id: number;
  note?: string;
  date: string;
}

export interface AddCategoryInput {
  name: string;
  parent_id?: number | null;
  icon?: string;
  sort_order?: number;
}

export interface DateRange {
  start: string;
  end: string;
}

export interface CategoryStats {
  category_id: number;
  category_name: string;
  category_icon: string;
  total: number;
  count: number;
  percentage: number;
}

export interface DailyStats {
  date: string;
  total: number;
  count: number;
}

export interface MonthlyStats {
  total: number;
  count: number;
  categories: CategoryStats[];
  dailyTotals: DailyStats[];
  vsLastMonth: number;
}

// Transaction type for income/expense toggle
export type TransactionType = 'expense' | 'income';

// Income record
export interface Income {
  id: number;
  amount: number;
  category_id: number;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}

// Income with joined category info
export interface IncomeWithCategory extends Income {
  category_name: string;
  category_icon: string;
  parent_category_name: string;
}

// Input for adding an income record
export interface AddIncomeInput {
  amount: number;
  category_id: number;
  note?: string;
  date: string;
}

// Monthly income statistics (same shape as MonthlyStats)
export interface MonthlyIncomeStats {
  total: number;
  count: number;
  categories: CategoryStats[];
  dailyTotals: DailyStats[];
  vsLastMonth: number;
}

// Unified transaction type for mixed bill list
export interface TransactionItem {
  id: number;
  type: TransactionType;
  amount: number;
  category_id: number;
  category_name: string;
  category_icon: string;
  parent_category_name: string;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}
