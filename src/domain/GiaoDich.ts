import type { TransactionType } from "@prisma/client";
import { ValidationError } from "@/lib/errors";

export interface GiaoDichProps {
  id: string;
  amount: number;
  type: TransactionType;
  occurredAt: Date;
  note: string | null;
  userId: string;
  categoryId: string;
}

/**
 * Thực thể miền GiaoDich — minh họa nguyên lý đóng gói (Encapsulation):
 * thuộc tính số tiền luôn được kiểm soát hợp lệ (> 0) qua phương thức nghiệp vụ.
 */
export class GiaoDich {
  private props: GiaoDichProps;

  constructor(props: GiaoDichProps) {
    GiaoDich.validateAmount(props.amount);
    if (Number.isNaN(props.occurredAt.getTime())) {
      throw new ValidationError("Ngày phát sinh giao dịch không hợp lệ.");
    }
    this.props = {
      ...props,
      note: props.note ? props.note.trim() : null,
    };
  }

  static validateAmount(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ValidationError("Số tiền giao dịch phải lớn hơn 0.");
    }
  }

  get id(): string {
    return this.props.id;
  }

  get amount(): number {
    return this.props.amount;
  }

  get type(): TransactionType {
    return this.props.type;
  }

  get occurredAt(): Date {
    return this.props.occurredAt;
  }

  get note(): string | null {
    return this.props.note;
  }

  get categoryId(): string {
    return this.props.categoryId;
  }

  updateAmount(newAmount: number): void {
    GiaoDich.validateAmount(newAmount);
    this.props.amount = newAmount;
  }

  isExpense(): boolean {
    return this.props.type === "EXPENSE";
  }

  isIncome(): boolean {
    return this.props.type === "INCOME";
  }

  toDTO() {
    return {
      ...this.props,
      occurredAt: this.props.occurredAt.toISOString(),
    };
  }
}
