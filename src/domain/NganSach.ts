import { ValidationError } from "@/lib/errors";

export type BudgetStatus = "SAFE" | "WARNING" | "EXCEEDED";

export interface NganSachProps {
  id: string;
  userId: string;
  categoryId: string | null;
  month: number;
  year: number;
  limitAmount: number;
  alertThreshold: number;
}

export interface BudgetEvaluation {
  spentAmount: number;
  remainingAmount: number;
  usagePercent: number;
  status: BudgetStatus;
}

/**
 * Thực thể miền NganSach — quản lý hạn mức theo tháng/danh mục và đánh giá vượt mức.
 */
export class NganSach {
  private readonly props: NganSachProps;

  constructor(props: NganSachProps) {
    if (!Number.isFinite(props.limitAmount) || props.limitAmount <= 0) {
      throw new ValidationError("Hạn mức ngân sách phải lớn hơn 0.");
    }
    if (!Number.isInteger(props.month) || props.month < 1 || props.month > 12) {
      throw new ValidationError("Tháng áp dụng ngân sách phải từ 1 đến 12.");
    }
    if (!Number.isInteger(props.year) || props.year < 2000 || props.year > 2100) {
      throw new ValidationError("Năm áp dụng ngân sách không hợp lệ.");
    }
    if (
      !Number.isInteger(props.alertThreshold) ||
      props.alertThreshold < 10 ||
      props.alertThreshold > 100
    ) {
      throw new ValidationError("Ngưỡng cảnh báo phải nằm trong khoảng 10% - 100%.");
    }
    this.props = props;
  }

  get limitAmount(): number {
    return this.props.limitAmount;
  }

  get alertThreshold(): number {
    return this.props.alertThreshold;
  }

  evaluateUsage(spentAmount: number): BudgetEvaluation {
    const safeSpent = Math.max(0, spentAmount);
    const usagePercent = Math.round((safeSpent / this.props.limitAmount) * 1000) / 10;
    const remainingAmount = this.props.limitAmount - safeSpent;

    let status: BudgetStatus = "SAFE";
    if (safeSpent > this.props.limitAmount) {
      status = "EXCEEDED";
    } else if (usagePercent >= this.props.alertThreshold) {
      status = "WARNING";
    }

    return {
      spentAmount: safeSpent,
      remainingAmount,
      usagePercent,
      status,
    };
  }
}
