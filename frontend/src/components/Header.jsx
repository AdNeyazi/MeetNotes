import { Link } from "react-router-dom";
import { Mic, LogOut, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const initials = (name, email) => {
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
};

export const Header = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <header
      className="sticky top-0 z-20 backdrop-blur bg-white/80 border-b border-slate-200"
      data-testid="app-header"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2.5 group"
          data-testid="header-logo-link"
        >
          <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition-colors">
            <Mic className="w-5 h-5" strokeWidth={2.4} />
          </span>
          <span className="font-display font-extrabold text-slate-900 text-lg tracking-tight">
            MeetNotes
          </span>
          <span className="hidden sm:inline text-xs text-slate-400 font-medium ml-1">
            / focus on the conversation
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {children}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 h-10 pl-1 pr-2 sm:pr-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                  data-testid="account-menu-trigger"
                  aria-label="Account menu"
                >
                  <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                    {initials(user.name, user.email)}
                  </span>
                  <span className="hidden sm:flex flex-col items-start leading-tight">
                    <span
                      className="text-xs font-semibold text-slate-900 max-w-[140px] truncate"
                      data-testid="account-user-name"
                    >
                      {user.name || user.email}
                    </span>
                    <span
                      className="text-[11px] text-slate-500 max-w-[140px] truncate"
                      data-testid="account-user-email"
                    >
                      {user.email}
                    </span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56"
                data-testid="account-menu-content"
              >
                <DropdownMenuLabel className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <div className="flex flex-col leading-tight">
                    <span className="text-sm font-semibold text-slate-900">
                      {user.name || "My Account"}
                    </span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      {user.email}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                  data-testid="logout-btn"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
};

// A tiny standalone logout button (kept exported in case any page needs a direct button).
export const LogoutButton = () => {
  const { logout } = useAuth();
  return (
    <Button
      onClick={logout}
      variant="outline"
      className="h-10 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50"
      data-testid="header-logout-btn"
    >
      <LogOut className="w-4 h-4 mr-2" /> Log out
    </Button>
  );
};
