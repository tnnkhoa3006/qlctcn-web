import type { UserRole } from "@prisma/client";
import { ForbiddenError } from "@/lib/errors";

export interface NguoiDungProps {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  currency: string;
  createdAt: Date;
}

/**
 * Thực thể miền NguoiDung — đóng gói trạng thái tài khoản và quyền hạn.
 */
export class NguoiDung {
  private readonly props: NguoiDungProps;

  constructor(props: NguoiDungProps) {
    this.props = props;
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get fullName(): string {
    return this.props.fullName;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get currency(): string {
    return this.props.currency;
  }

  isAdmin(): boolean {
    return this.props.role === "ADMIN";
  }

  ensureActive(): void {
    if (!this.props.isActive) {
      throw new ForbiddenError(
        "Tài khoản của bạn đã bị khóa bởi quản trị viên."
      );
    }
  }

  toPublicDTO() {
    return {
      id: this.props.id,
      email: this.props.email,
      fullName: this.props.fullName,
      role: this.props.role,
      isActive: this.props.isActive,
      currency: this.props.currency,
      createdAt: this.props.createdAt.toISOString(),
    };
  }
}
