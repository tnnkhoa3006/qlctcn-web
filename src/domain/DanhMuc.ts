import type { TransactionType, UserRole } from "@prisma/client";
import { ForbiddenError, ValidationError } from "@/lib/errors";

export interface DanhMucProps {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isSystem: boolean;
  userId: string | null;
}

/**
 * Thực thể miền DanhMuc — kiểm soát quy tắc đặt tên và quyền chỉnh sửa.
 */
export class DanhMuc {
  private props: DanhMucProps;

  constructor(props: DanhMucProps) {
    const trimmed = props.name.trim();
    if (trimmed.length < 1 || trimmed.length > 50) {
      throw new ValidationError("Tên danh mục phải từ 1 đến 50 ký tự.");
    }
    this.props = { ...props, name: trimmed };
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get type(): TransactionType {
    return this.props.type;
  }

  get isSystem(): boolean {
    return this.props.isSystem;
  }

  get userId(): string | null {
    return this.props.userId;
  }

  ensureEditableBy(actorId: string, actorRole: UserRole): void {
    if (this.props.isSystem) {
      if (actorRole !== "ADMIN") {
        throw new ForbiddenError(
          "Chỉ quản trị viên mới có thể sửa hoặc xóa danh mục mặc định của hệ thống."
        );
      }
      return;
    }
    if (this.props.userId !== actorId && actorRole !== "ADMIN") {
      throw new ForbiddenError("Bạn không có quyền thao tác trên danh mục này.");
    }
  }

  toDTO() {
    return { ...this.props };
  }
}
