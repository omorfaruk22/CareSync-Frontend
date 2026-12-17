"use client";

import {
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode } from "react";

import { Logo } from "@/components/shared/Logo";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn, getInitials } from "@/lib/utils";
import { dashboardPathFor } from "@/providers/AuthProvider";
import type { User } from "@/types";

import { TAB_TITLES, dashboardNav } from "./nav-config";

interface DashboardChromeProps {
  user: User;
  children: ReactNode;
  onLogout: () => void;
}

function SidebarNav({
  user,
  activeTab,
  onNavigate,
}: {
  user: User;
  activeTab: string;
  onNavigate?: () => void;
}) {
  const items = dashboardNav(user.role);

  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1">
      {items.map((item) => {
        const active =
          item.tab === activeTab ||
          (activeTab === "" && item.href === dashboardPathFor(user.role));
        return (
          <Link
            key={item.tab}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <item.icon className="h-4.5 w-4.5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Shared dashboard frame: sidebar, topbar and content area. */
export function DashboardChrome({
  user,
  children,
  onLogout,
}: DashboardChromeProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "";
  const title = TAB_TITLES[activeTab] ?? "Dashboard";

  const goHome = () => router.push("/");

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center border-b px-5">
          <Link href="/" aria-label="CareSync home">
            <Logo />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            {user.role === "admin"
              ? "Administration"
              : user.role === "operator"
                ? "Specialist workspace"
                : "Patient portal"}
          </p>
          <SidebarNav user={user} activeTab={activeTab} />
        </div>

        <div className="border-t p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-muted/60 p-2.5">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="text-xs">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <RoleBadge role={user.role} className="mt-0.5" />
            </div>
          </div>
          <div className="flex gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={goHome}
            >
              <Home className="h-4 w-4" />
              Site
            </Button>
            <Button variant="ghost" size="sm" className="flex-1 text-destructive" onClick={onLogout}>
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open dashboard menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 max-w-[85%] p-0">
                <SheetHeader className="border-b p-4">
                  <SheetTitle asChild>
                    <Link href="/">
                      <Logo />
                    </Link>
                  </SheetTitle>
                </SheetHeader>
                <div className="p-3">
                  <SidebarNav
                    user={user}
                    activeTab={activeTab}
                    onNavigate={() => {
                      const closeButton =
                        document.querySelector<HTMLElement>(
                          "button[aria-label='Close']",
                        );
                      closeButton?.click();
                    }}
                  />
                </div>
              </SheetContent>
            </Sheet>

            <div>
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {pathname.split("/").pop() === "admin"
                  ? "Admin"
                  : pathname.split("/").pop() === "operator"
                    ? "Specialist"
                    : "Patient"}{" "}
                dashboard
              </p>
              <h1 className="text-base leading-tight font-semibold sm:text-lg">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-2 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40"
                  aria-label="Account menu"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="text-xs">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-32 truncate text-sm font-medium sm:block">
                    {user.name}
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-1 p-3">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">
                      {user.name}
                    </span>
                    <RoleBadge role={user.role} />
                  </span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">Profile Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/">
                    <LayoutDashboard />
                    Back to website
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
