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
