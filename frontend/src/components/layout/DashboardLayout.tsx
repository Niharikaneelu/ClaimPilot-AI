import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  FileText,
  ClipboardList,
  LogOut,
  UserCircle,
  PlusCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user, signOut } = useAuth();

  const links = [
    { label: "Overview", path: "/customer", icon: LayoutDashboard },
    { label: "My policies", path: "/customer/policies", icon: ShieldCheck },
    { label: "My claims", path: "/customer/claims", icon: ClipboardList },
    { label: "Submit claim", path: "/customer/new-claim", icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      <aside className="bg-slate-950 p-5 text-white lg:fixed lg:inset-y-0 lg:w-64">
        <Link to="/" className="flex items-center gap-3 px-2 py-4 text-xl font-bold">
          <ShieldCheck className="h-8 w-8 text-teal-400" />
          ClaimPilot AI
        </Link>

        <p className="mb-4 mt-8 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Policyholder portal
        </p>

        <nav className="space-y-2">
          {links.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  isActive
                    ? "bg-teal-500/15 text-teal-400"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <item.icon size={19} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-8 rounded-xl border border-slate-800 p-4 lg:absolute lg:bottom-5 lg:left-5 lg:right-5">
          <div className="flex items-center gap-3">
            <UserCircle className="h-8 w-8 text-teal-400" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user?.full_name}
              </p>
              <p className="text-xs text-slate-400">Policyholder</p>
            </div>
          </div>

          <button
            onClick={signOut}
            className="mt-4 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:ml-64">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <FileText size={18} />
            Insurance workspace
          </div>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
            Policyholder
          </span>
        </header>

        <main className="mx-auto max-w-7xl p-5 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
