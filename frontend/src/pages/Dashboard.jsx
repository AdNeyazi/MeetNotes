import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Plus,
  Mic,
  FileText,
  Trash2,
  Clock,
  CalendarDays,
  ShieldCheck,
  Video,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteSession, listSessions } from "@/lib/storage";
import { formatDuration } from "@/lib/summarize";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";

const formatDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
};

const EmptyState = () => (
  <div
    className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center mn-fade-in"
    data-testid="empty-state"
  >
    <div className="mx-auto w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-5">
      <Mic className="w-7 h-7 text-blue-600" strokeWidth={2.2} />
    </div>
    <h2 className="font-display text-2xl font-bold text-slate-900">
      No recordings yet
    </h2>
    <p className="mt-2 text-slate-500 max-w-md mx-auto">
      Start your first meeting and MeetNotes will capture the transcript and
      turn it into clean, downloadable notes.
    </p>
    <Link to="/record" data-testid="empty-state-new-recording-link">
      <Button
        className="mt-6 h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm"
        data-testid="empty-state-new-recording-btn"
      >
        <Plus className="w-4 h-4 mr-2" /> Start your first recording
      </Button>
    </Link>
  </div>
);

const SessionCard = ({ session, onDelete }) => (
  <div
    className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all mn-fade-in"
    data-testid={`session-card-${session.id}`}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
        {session.mode === "video" ? (
          <Video className="w-5 h-5" />
        ) : (
          <Mic className="w-5 h-5" />
        )}
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50"
            aria-label="Delete recording"
            data-testid={`session-delete-btn-${session.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent data-testid="delete-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this recording?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the notes and transcript from your
              account. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="delete-cancel-btn">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 hover:bg-red-600"
              onClick={() => onDelete(session.id)}
              data-testid="delete-confirm-btn"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    <h3
      className="mt-4 font-display font-bold text-lg text-slate-900 line-clamp-1"
      data-testid={`session-title-${session.id}`}
    >
      {session.title || "Untitled meeting"}
    </h3>
    <p className="text-sm text-slate-500 line-clamp-1 mt-1">
      {session.participants || "No participants noted"}
    </p>
    <div className="mt-5 flex items-center gap-4 text-xs text-slate-500">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="w-3.5 h-3.5" />
        {formatDate(session.date || session.createdAt)}
      </span>
      <span className="inline-flex items-center gap-1.5 font-mono">
        <Clock className="w-3.5 h-3.5" />
        {formatDuration(session.durationSec || 0)}
      </span>
    </div>
    <Link
      to={`/review/${session.id}`}
      className="mt-5 block"
      data-testid={`session-open-link-${session.id}`}
    >
      <Button
        variant="outline"
        className="w-full h-10 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
      >
        <FileText className="w-4 h-4 mr-2" /> View / Download
      </Button>
    </Link>
  </div>
);

export default function Dashboard() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await listSessions();
        if (!cancelled) setSessions(data);
      } catch (err) {
        if (!cancelled) toast.error(formatApiError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      toast.success("Recording deleted");
    } catch (err) {
      toast.error(formatApiError(err));
    }
  };

  const totalMinutes = useMemo(
    () =>
      Math.round(
        sessions.reduce((acc, s) => acc + (s.durationSec || 0), 0) / 60,
      ),
    [sessions],
  );

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <div className="min-h-screen">
      <Header>
        <Button
          onClick={() => navigate("/record")}
          className="h-10 px-4 sm:px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm"
          data-testid="header-new-recording-btn"
        >
          <Plus className="w-4 h-4 sm:mr-2" />{" "}
          <span className="hidden sm:inline">New Recording</span>
        </Button>
      </Header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 mn-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-blue-600 tracking-wide uppercase">
              Your workspace
            </p>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
              {firstName ? `Welcome, ${firstName}.` : "Focus on the meeting."}
            </h1>
            <p className="mt-3 text-slate-500 max-w-xl">
              MeetNotes records, transcribes and turns your conversations into
              clean, structured notes — scoped privately to your account.
            </p>
          </div>
          <div
            className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-emerald-700 text-xs font-medium"
            data-testid="privacy-badge"
          >
            <ShieldCheck className="w-4 h-4" />
            Private to your account
          </div>
        </div>

        {sessions.length > 0 && (
          <div
            className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4"
            data-testid="stats-row"
          >
            <StatCard label="Total sessions" value={sessions.length} />
            <StatCard label="Minutes captured" value={totalMinutes} />
            <StatCard
              label="Latest"
              value={formatDate(sessions[0].date || sessions[0].createdAt)}
              small
            />
            <StatCard label="Storage" value="Your account" small />
          </div>
        )}

        {loading ? (
          <div
            className="mt-16 flex items-center justify-center gap-3 text-slate-400"
            data-testid="dashboard-loading"
          >
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Loading your sessions…</span>
          </div>
        ) : sessions.length === 0 ? (
          <EmptyState />
        ) : (
          <div
            className="mt-10 grid gap-5 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            data-testid="sessions-grid"
          >
            {sessions.map((s) => (
              <SessionCard key={s.id} session={s} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

const StatCard = ({ label, value, small = false }) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-4">
    <div className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
      {label}
    </div>
    <div
      className={`mt-1 font-display font-bold text-slate-900 ${small ? "text-base" : "text-2xl"}`}
    >
      {value}
    </div>
  </div>
);
