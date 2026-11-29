export type UserRole = "USER" | "ADMIN";
export type TransactionType = "INCOME" | "EXPENSE";
export type BudgetStatus = "SAFE" | "WARNING" | "EXCEEDED";

export interface SessionUserDTO {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  currency: string;
  createdAt: string | Date;
}

export interface CategoryDTO {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isSystem: boolean;
  userId: string | null;
}

export interface TransactionDTO {
  id: string;
  amount: number;
  type: TransactionType;
  occurredAt: string;
  note: string | null;
  categoryId: string;
  category: {
    id: string;
    name: string;
    type: TransactionType;
    icon: string;
    color: string;
  };
}

export interface BudgetDTO {
  id: string;
  categoryId: string | null;
  category: {
    id: string;
    name: string;
    icon: string;
    color: string;
  } | null;
  month: number;
  year: number;
  limitAmount: number;
  alertThreshold: number;
  spentAmount: number;
  remainingAmount: number;
  usagePercent: number;
  status: BudgetStatus;
}

export interface DashboardAnalyticsDTO {
  period: { month: number; year: number };
  summary: {
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
    savingRate: number;
    transactionCount: number;
    incomeChangePercent: number;
    expenseChangePercent: number;
  };
  cashflowTrend: Array<{
    key: string;
    label: string;
    month: number;
    year: number;
    income: number;
    expense: number;
    balance: number;
  }>;
  expenseByCategory: Array<{
    categoryId: string;
    categoryName: string;
    type: TransactionType;
    color: string;
    totalAmount: number;
    transactionCount: number;
    sharePercent: number;
  }>;
  incomeByCategory: Array<{
    categoryId: string;
    categoryName: string;
    type: TransactionType;
    color: string;
    totalAmount: number;
    transactionCount: number;
    sharePercent: number;
  }>;
  budgets: BudgetDTO[];
  budgetAlerts: BudgetDTO[];
  recentTransactions: Array<Omit<TransactionDTO, "categoryId">>;
}
