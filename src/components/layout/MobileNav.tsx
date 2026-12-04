/**
 * TÊN FILE: MobileNav.tsx
 * CÔNG DỤNG: Thanh đầu trang (Header) và thanh điều hướng đáy (Bottom Navigation Bar) cho Mobile/Tablet (< 1024px).
 * PHẠM VI DÙNG: Root Layout (AppShell).
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Settings } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { ThemeToggle } from "./ThemeToggle";

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isActiveStudySession(pathname: string): boolean {
  return /^\/session\/[^/]+$/.test(pathname);
}

export function MobileTopBar() {
  const pathname = usePathname();
  const onSettings = isActivePath(pathname, "/settings");

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
      <Link href="/" className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-on-primary">
          <GraduationCap className="h-4 w-4" />
        </div>
        <span className="font-heading text-base font-bold text-foreground">Quiz Mastery</span>
      </Link>
      <div className="flex items-center gap-2">
        <Link
          href="/settings"
          aria-label="Cài đặt"
          aria-current={onSettings ? "page" : undefined}
          className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            onSettings
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-card text-foreground hover:bg-muted"
          }`}
        >
          <Settings className="h-4 w-4" />
        </Link>
        <ThemeToggle compact />
      </div>
    </header>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  if (isActiveStudySession(pathname)) return null;

  // Hiển thị 5 mục chính vừa khít chiều ngang 375px với touch target >= 44px
  const visibleItems = NAV_ITEMS.slice(0, 5);

  return (
    <nav
      aria-label="Điều hướng di động"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card lg:hidden"
    >
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="truncate">{item.shortLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}
