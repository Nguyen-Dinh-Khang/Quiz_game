/**
 * TÊN FILE: AppShell.tsx
 * CÔNG DỤNG: Khung giao diện tổng thể kết hợp Sidebar (Desktop), MobileTopBar/MobileBottomNav (Mobile)
 *            và bọc Suspense cho các thành phần đọc pathname để tương thích Next.js Cache Components.
 * PHẠM VI DÙNG: Root Layout (src/app/layout.tsx).
 */
import { Suspense, type ReactNode } from "react";
import { SakugaCanvas } from "@/components/ui/SakugaCanvas";
import { PwaRegister } from "./PwaRegister";
import { Sidebar } from "./Sidebar";
import { MobileBottomNav, MobileTopBar } from "./MobileNav";

interface AppShellProps {
  children: ReactNode;
}

function SidebarFallback() {
  return <aside className="hidden lg:block lg:w-[300px] lg:shrink-0 lg:border-r lg:border-border lg:bg-card" />;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <PwaRegister />
      <SakugaCanvas />
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>

      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<header className="sticky top-0 z-30 h-14 border-b border-border bg-card lg:hidden" />}>
          <MobileTopBar />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {children}
        </main>
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
      </div>
    </div>
  );
}
