import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Mic, Eye, EyeOff, UserPlus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await register(email.trim(), password, name.trim());
      toast.success(`Welcome to MeetNotes, ${name.trim() || "friend"}!`);
      navigate("/", { replace: true });
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="flex items-center justify-center p-6 sm:p-10 mn-fade-in">
        <div className="w-full max-w-md">
          <Link to="/login" className="inline-flex items-center gap-2.5 mb-10">
            <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Mic className="w-5 h-5" strokeWidth={2.4} />
            </span>
            <span className="font-display font-extrabold text-slate-900 text-lg tracking-tight">
              MeetNotes
            </span>
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-2 text-slate-500">
            Your meetings, transcripts and notes — kept private to you.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4" data-testid="signup-form">
            <div>
              <Label htmlFor="name" className="text-slate-700 font-medium mb-1.5 block">
                Full name
              </Label>
              <Input
                id="name"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="h-11 rounded-xl border-slate-200 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
                data-testid="signup-name-input"
              />
            </div>
            <div>
              <Label
                htmlFor="signup-email"
                className="text-slate-700 font-medium mb-1.5 block"
              >
                Email
              </Label>
              <Input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="h-11 rounded-xl border-slate-200 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
                data-testid="signup-email-input"
              />
            </div>
            <div>
              <Label
                htmlFor="signup-password"
                className="text-slate-700 font-medium mb-1.5 block"
              >
                Password
              </Label>
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-11 rounded-xl border-slate-200 pr-10 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
                  data-testid="signup-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPw ? "Hide password" : "Show password"}
                  data-testid="signup-password-toggle-btn"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
                data-testid="signup-error"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm"
              data-testid="signup-submit-btn"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              {submitting ? "Creating…" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-blue-600 font-semibold hover:text-blue-700"
              data-testid="link-to-login"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:flex flex-col justify-between p-12 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.6),transparent_60%),radial-gradient(circle_at_80%_60%,rgba(16,185,129,0.35),transparent_55%)]" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-blue-300">
            <ShieldCheck className="w-4 h-4" /> Private by design
          </span>
        </div>
        <div className="relative">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Your account.
            <br />
            <span className="text-blue-300">Your meetings.</span>
          </h2>
          <p className="mt-4 text-slate-300 max-w-md">
            Every recording is scoped to your account. No one else — not even
            other MeetNotes users — can see it.
          </p>
        </div>
        <div className="relative text-xs text-slate-400">
          © {new Date().getFullYear()} MeetNotes
        </div>
      </div>
    </div>
  );
}
