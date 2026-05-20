"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Activity,
  ClipboardList,
  ShieldAlert,
  Terminal,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/identity", label: "Identity", icon: Users },
  { href: "/signins", label: "Sign-ins", icon: Activity },
  { href: "/audit", label: "Audit log", icon: ClipboardList },
  { href: "/incidents", label: "Incidents", icon: ShieldAlert },
  { href: "/signals", label: "Top signals", icon: AlertTriangle },
  { href: "/hunting", label: "KQL hunting", icon: Terminal },
];

export function Sidebar({ mode }: { mode: string }) {
  const path = usePathname();
  return (
    <aside className="hidden md:flex md:w-60 md:flex-col border-r bg-card">
      <div className="px-5 py-5 border-b">
        <div className="text-base font-semibold">Security Dashboard</div>
        <div className="mt-1 text-xs text-muted-foreground">
          Mode:{" "}
          <span className={cn("font-medium", mode === "live" ? "text-emerald-500" : "text-amber-500")}>
            {mode}
          </span>
        </div>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? path === "/" : path?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t px-5 py-3 text-[11px] text-muted-foreground">
        Entra ID · Microsoft Sentinel
      </div>
    </aside>
  );
}
