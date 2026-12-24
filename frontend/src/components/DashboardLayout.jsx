import { NavLink, Link, useLocation } from "react-router";
import { UserButton } from "@clerk/clerk-react";
import { BookOpen, Clock, LayoutDashboard, ListChecks, Settings, Users, VideoIcon } from "lucide-react";

const MENU = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/sheet", label: "Interview sheet", icon: ListChecks },
  { to: "/problems", label: "All problems", icon: BookOpen },
  { to: "/sessions/active", label: "Live sessions", icon: Users },
  { to: "/sessions/history", label: "History", icon: Clock },
  { to: "/recordings", label: "Recordings", icon: VideoIcon },
  { to: "/settings", label: "Settings", icon: Settings },
];

function DashboardLayout({ children }) {
  const { pathname } = useLocation();
  return (
    <>
      <header className="topbar">
        <Link to="/" className="topbar-brand">
          <img src="/logo.png" alt="" />
          <span className="s-display">Codevanta</span>
        </Link>
        <UserButton />
      </header>
      <div className="shell">
        <nav className="shell-menu" aria-label="Codevanta">
          {MENU.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}>
              <Icon className="size-5" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <main className="s-page p-6 space-y-8" key={pathname}>{children}</main>
      </div>
    </>
  );
}

export default DashboardLayout;
