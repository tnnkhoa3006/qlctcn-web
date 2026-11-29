"use client";

import {
  Banknote,
  Car,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Wallet,
} from "lucide-react";

export const ICON_OPTIONS = [
  { value: "utensils", label: "Ăn uống" },
  { value: "car", label: "Di chuyển" },
  { value: "home", label: "Nhà ở" },
  { value: "shopping-bag", label: "Mua sắm" },
  { value: "gamepad-2", label: "Giải trí" },
  { value: "heart-pulse", label: "Sức khỏe" },
  { value: "graduation-cap", label: "Giáo dục" },
  { value: "receipt", label: "Hóa đơn" },
  { value: "banknote", label: "Tiền lương" },
  { value: "gift", label: "Thưởng/Quà" },
  { value: "trending-up", label: "Đầu tư" },
  { value: "wallet", label: "Ví tiền" },
] as const;

export const COLOR_OPTIONS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#16a34a",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

export function CategoryIcon({
  icon,
  className = "w-4 h-4",
}: {
  icon: string;
  className?: string;
}) {
  switch (icon) {
    case "utensils":
      return <Utensils className={className} />;
    case "car":
      return <Car className={className} />;
    case "home":
      return <Home className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
    case "gamepad-2":
      return <Gamepad2 className={className} />;
    case "heart-pulse":
      return <HeartPulse className={className} />;
    case "graduation-cap":
      return <GraduationCap className={className} />;
    case "receipt":
      return <Receipt className={className} />;
    case "banknote":
      return <Banknote className={className} />;
    case "gift":
      return <Gift className={className} />;
    case "trending-up":
      return <TrendingUp className={className} />;
    default:
      return <Wallet className={className} />;
  }
}
