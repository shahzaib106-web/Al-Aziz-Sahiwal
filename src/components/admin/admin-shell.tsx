"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  History,
  Users,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Settings,
  ShoppingBag,
  Tags,
  UtensilsCrossed,
  X
} from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  children: ReactNode;
  fullName: string;
  role: "admin" | "staff";
}

export function AdminShell({ children, fullName, role }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const links = [
    ...(role === "admin"
      ? [{ href: "/admin", label: "Overview", icon: LayoutDashboard }]
      : []),
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
    ...(role === "admin"
      ? [
          { href: "/admin/menu", label: "Menu & Prices", icon: UtensilsCrossed },
          { href: "/admin/categories", label: "Categories", icon: Tags },
          { href: "/admin/staff", label: "Staff & Roles", icon: Users },
          { href: "/admin/settings", label: "Settings", icon: Settings },
          { href: "/admin/audit-logs", label: "Audit Log", icon: History }
        ]
      : [])
  ];

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/15 px-5 py-5">
        <Image
          src={BRAND.logoPath}
          alt={BRAND.nameUr}
          width={BRAND.logoWidth}
          height={BRAND.logoHeight}
          className="h-14 w-auto object-contain"
        />
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-brand-yellow">
          {role === "admin" ? "Administrator Panel" : "Staff Panel"}
        </p>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1.5 px-3 py-5">
        {links.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex min-h-[44px] items-center gap-3 rounded-xl px-4 text-sm font-semibold transition",
                active ? "bg-brand-red text-white shadow" : "text-white/85 hover:bg-white/10"
              )}
            >
              <item.icon className="h-4 w-4" /> {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/15 p-4">
        <p className="truncate px-2 text-xs text-white/70">{fullName}</p>
        <Link
          href="/"
          target="_blank"
          className="mt-3 flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-xs font-semibold text-white/80 hover:bg-white/10"
        >
          <ExternalLink className="h-3.5 w-3.5" /> View Restaurant Website
        </Link>
        <button
          type="button"
          data-testid="admin-logout-button"
          onClick={handleLogout}
          className="mt-1 flex min-h-[42px] w-full items-center gap-2 rounded-lg px-3 text-xs font-bold text-brand-yellow hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f4ef] font-sans text-brand-ink">
      <div className="flex items-center justify-between border-b border-brand-line bg-brand-ink-red px-4 py-3 text-white lg:hidden">
        <button
          type="button"
          aria-label="Toggle admin menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-white/10"
        >
          {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
        <span className="text-sm font-bold text-brand-yellow">Al Aziz {role === "admin" ? "Admin" : "Staff"}</span>
        <span className="w-11" />
      </div>

      {open ? (
        <div className="fixed inset-0 top-[62px] z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)}>
          <aside
            className="h-full w-72 bg-brand-ink-red text-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      ) : null}

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-brand-ink-red text-white lg:block">
        {navContent}
      </aside>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
