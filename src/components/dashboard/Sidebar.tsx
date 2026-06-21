"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Rocket,
  Table,
  Image as ImageIcon,
  FileText,
  Trash2,
  Settings,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  LogOut,
  FolderLock,
  ChevronDown,
  Building
} from "lucide-react";

interface SidebarProps {
  user: {
    name?: string | null;
    email?: string | null;
  };
  activeTeam?: {
    id: string;
    name: string;
  };
  teams?: Array<{ id: string; name: string }>;
}

export default function Sidebar({ user, activeTeam, teams = [] }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [teamMenuOpen, setTeamMenuOpen] = useState(false);

  const navItems = [
    { name: "Quick Launch", href: "/dashboard/quick-launch", icon: Rocket },
    { name: "Sheets Launcher", href: "/dashboard/sheets", icon: Table },
    { name: "Creative Staging", href: "/dashboard/creatives", icon: ImageIcon },
    { name: "Templates", href: "/dashboard/templates", icon: FileText },
    { name: "Auto Delete Rules", href: "/dashboard/auto-delete", icon: Trash2 },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
    { name: "Billing", href: "/dashboard/billing", icon: CreditCard },
  ];

  return (
    <aside
      className={`glass-panel flex flex-col h-screen sticky top-0 left-0 transition-all duration-300 z-30 border-r border-border ${
        collapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <span className="h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-purple-400 flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform duration-200">
              A
            </span>
            <span className="font-bold text-lg bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent tracking-tight">
              AdLaunch
            </span>
          </Link>
        )}
        {collapsed && (
          <span className="h-8 w-8 mx-auto rounded-lg bg-gradient-to-tr from-primary to-purple-400 flex items-center justify-center font-bold text-lg text-white">
            A
          </span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-muted-foreground hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors hidden md:block"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Team / Workspace Switcher */}
      {!collapsed && (
        <div className="p-3 border-b border-border relative">
          <button
            onClick={() => setTeamMenuOpen(!teamMenuOpen)}
            className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-white/5 border border-white/5 transition-all text-sm font-medium text-left"
          >
            <span className="flex items-center gap-2 truncate">
              <Building size={16} className="text-primary shrink-0" />
              <span className="truncate">{activeTeam?.name || "Select Workspace"}</span>
            </span>
            <ChevronDown size={14} className="text-muted-foreground shrink-0" />
          </button>

          {teamMenuOpen && (
            <div className="absolute top-full left-3 right-3 mt-1 bg-zinc-950 border border-border rounded-lg shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
              <div className="px-2 py-1 text-xs text-muted-foreground font-semibold">Workspaces</div>
              {teams.map((t) => (
                <button
                  key={t.id}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-primary/10 hover:text-white transition-colors truncate flex items-center gap-2 ${
                    activeTeam?.id === t.id ? "bg-white/5 text-primary font-medium" : "text-zinc-300"
                  }`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  {t.name}
                </button>
              ))}
              <div className="border-t border-border mt-1 pt-1">
                <Link
                  href="/dashboard/settings?tab=teams"
                  onClick={() => setTeamMenuOpen(false)}
                  className="block text-center text-xs py-1.5 text-primary hover:underline"
                >
                  Manage Workspaces
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 p-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? "bg-primary text-white shadow-lg shadow-primary/25"
                  : "text-muted-foreground hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon
                size={18}
                className={`${isActive ? "text-white" : "text-muted-foreground group-hover:text-primary"} transition-colors`}
              />
              {!collapsed && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User Session Info / Action */}
      <div className="p-4 border-t border-border mt-auto">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2">
            <div className="truncate flex-1">
              <p className="text-sm font-semibold text-white truncate">{user.name || "User"}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email || ""}</p>
            </div>
            <button
              onClick={() => {
                // handle signout
              }}
              title="Log out"
              className="text-muted-foreground hover:text-red-400 p-2 rounded-md hover:bg-white/5 transition-colors shrink-0"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {}}
            title="Log out"
            className="text-muted-foreground hover:text-red-400 p-2 rounded-md hover:bg-white/5 transition-colors w-full flex justify-center"
          >
            <LogOut size={18} />
          </button>
        )}
      </div>
    </aside>
  );
}
