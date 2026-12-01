/**
 * TÊN FILE: nav-items.ts
 * CÔNG DỤNG: Danh sách điều hướng chuẩn cho hệ thống giao diện chính của Quiz Mastery Web.
 * PHẠM VI DÙNG: Sidebar (Desktop) và MobileNav (Mobile/Tablet).
 */
import type { LucideIcon } from "lucide-react";
import { BarChart3, BookOpen, Home, PenTool, RotateCcw, Settings } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Tổng quan", shortLabel: "Trang chủ", icon: Home },
  { href: "/library", label: "Thư viện Bộ đề", shortLabel: "Bộ đề", icon: BookOpen },
  { href: "/mistakes", label: "Trung tâm Câu sai", shortLabel: "Câu sai", icon: RotateCcw },
  { href: "/analytics", label: "Thống kê Dài hạn", shortLabel: "Thống kê", icon: BarChart3 },
  { href: "/builder", label: "Quiz Studio", shortLabel: "Tạo đề", icon: PenTool },
  { href: "/settings", label: "Cài đặt", shortLabel: "Cài đặt", icon: Settings },
];
