import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Download,
  FileText,
  FileDown,
  Save,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Users,
  CalendarDays,
  Clock,
  Play,
  RefreshCw,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { getSession, getSessionBlob, updateSession } from "@/lib/storage";
import { summarizeTranscript, formatDuration } from "@/lib/summarize";
import { exportPdf, exportDocx } from "@/lib/exporters";
import { formatApiError } from "@/lib/api";

export default function Review() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [transcript, setTranscript] = useState("");
  const [notes, setNotes] = useState({ requirements: [], actionItems: [] });
  const [title, setTitle] = useState("");
  const [participants, setParticipants] = useState("");
  const [date, setDate] = useState("");
  const [transcriptOpen, setTranscriptOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const mediaRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await getSession(id);
        if (cancelled) return;
        if (!s) {
          toast.error("Recording not found");
          navigate("/");
          return;
        }
        setSession(s);
        setTranscript(s.transcript || "");
        setNotes(s.notes || { requirements: [], actionItems: [] });
        setTitle(s.title || "");
        setParticipants(s.participants || "");
        setDate(s.date || "");
      } catch (err) {
        if (cancelled) return;
        toast.error(formatApiError(err));
        navigate("/");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const blobEntry = useMemo(() => (session ? getSessionBlob(session.id) : null), [session]);
  const isVideo = session?.mode === "video";

  useEffect(() => {
    if (mediaRef.current && blobEntry) {
      mediaRef.current.src = blobEntry.url;
    }
  }, [blobEntry]);

  const persist = async (patch, { silent = false } = {}) => {
    if (!session) return;
    const body = {
      title: title.trim() || "Untitled meeting",
      participants,
      date,
      transcript,
      notes,
      durationLabel: formatDuration(session.durationSec || 0),
      ...patch,
    };
    try {
      const updated = await updateSession(session.id, body);
      setSession(updated);
      if (!silent) toast.success("Saved to your account");
    } catch (err) {
      toast.error(formatApiError(err));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    await persist({});
    setSaving(false);
  };

  const handleRegenerate = async () => {
    const n = summarizeTranscript(transcript);
    setNotes(n);
    await persist({ notes: n }, { silent: true });
    toast.success("Notes regenerated from transcript");
  };

  const buildExportSession = () => ({
    ...session,
    title: title.trim() || "Untitled meeting",
    participants,
    date,
    transcript,
    notes,
    durationLabel: formatDuration(session?.durationSec || 0),
  });

  const handlePdf = () => {
    exportPdf(buildExportSession());
    toast.success("PDF downloaded");
  };

  const handleDocx = async () => {
    await exportDocx(buildExportSession());
    toast.success("Word document downloaded");
  };

  const updateList = (key, idx, value) => {
    setNotes((prev) => {
      const arr = [...prev[key]];
      arr[idx] = value;
      return { ...prev, [key]: arr };
    });
  };
  const removeItem = (key, idx) => {
    setNotes((prev) => {
      const arr = [...prev[key]];
      arr.splice(idx, 1);
      return { ...prev, [key]: arr };
    });
  };
  const addItem = (key) => {
    setNotes((prev) => ({ ...prev, [key]: [...prev[key], ""] }));
  };

  if (!session) return null;

  return (
    <div className="min-h-screen">
      <Header>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl"
            data-testid="back-to-dashboard-btn"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Dashboard
          </Button>
          <Button
            onClick={handleSave}
            variant="outline"
            className="h-10 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
            data-testid="save-session-btn"
          >
            <Save className="w-4 h-4 mr-2" /> {saving ? "Saving…" : "Save"}
          </Button>
          <Button
            onClick={handleDocx}
            variant="outline"
            className="h-10 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
            data-testid="download-docx-btn"
          >
            <FileDown className="w-4 h-4 mr-2" /> Word
          </Button>
          <Button
            onClick={handlePdf}
            className="h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm"
            data-testid="download-pdf-btn"
          >
            <Download className="w-4 h-4 mr-2" /> PDF
          </Button>
        </div>
      </Header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 mn-fade-in">
        {/* Title strip */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
            Meeting review
          </p>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 h-auto text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-slate-900 border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent"
            data-testid="review-title-input"
          />
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-8 w-auto rounded-lg border-slate-200 bg-white text-sm text-slate-700"
                data-testid="review-date-input"
              />
            </span>
            <span className="inline-flex items-center gap-2 flex-1 min-w-[200px]">
              <Users className="w-4 h-4" />
              <Input
                value={participants}
                onChange={(e) => setParticipants(e.target.value)}
                placeholder="Participants"
                className="h-8 rounded-lg border-slate-200 bg-white text-sm text-slate-700"
                data-testid="review-participants-input"
              />
            </span>
            <span className="inline-flex items-center gap-2 font-mono text-slate-700">
              <Clock className="w-4 h-4" />
              {formatDuration(session.durationSec || 0)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* -------- Left column: Playback + Notes -------- */}
          <section className="lg:col-span-3 space-y-6">
            {/* Playback */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tracking-wide uppercase">
                <Play className="w-3.5 h-3.5" /> Playback
              </div>
              {blobEntry ? (
                isVideo ? (
                  <video
                    ref={mediaRef}
                    controls
                    className="mt-3 w-full rounded-xl bg-slate-900"
                    data-testid="playback-video"
                  />
                ) : (
                  <audio
                    ref={mediaRef}
                    controls
                    className="mt-3 w-full"
                    data-testid="playback-audio"
                  />
                )
              ) : (
                <div
                  className="mt-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 p-5 text-sm text-slate-500"
                  data-testid="playback-unavailable"
                >
                  Playback isn&apos;t available for this session (the recording
                  only lives in-memory during your browser session). The
                  transcript and notes are safely saved.
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Auto-generated notes
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  onClick={handleRegenerate}
                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl"
                  data-testid="regenerate-notes-btn"
                >
                  <RefreshCw className="w-4 h-4 mr-2" /> Regenerate
                </Button>
              </div>

              <NoteList
                title="Key Requirements / Discussion Points"
                items={notes.requirements}
                onChange={(i, v) => updateList("requirements", i, v)}
                onRemove={(i) => removeItem("requirements", i)}
                onAdd={() => addItem("requirements")}
                testIdPrefix="requirement"
              />
              <NoteList
                title="Action Items"
                items={notes.actionItems}
                onChange={(i, v) => updateList("actionItems", i, v)}
                onRemove={(i) => removeItem("actionItems", i)}
                onAdd={() => addItem("actionItems")}
                testIdPrefix="action-item"
              />
            </div>
          </section>

          {/* -------- Right column: Transcript editor -------- */}
          <section className="lg:col-span-2">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:sticky lg:top-24">
              <Collapsible open={transcriptOpen} onOpenChange={setTranscriptOpen}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </span>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Full transcript
                    </h2>
                  </div>
                  <CollapsibleTrigger asChild>
                    <button
                      className="text-slate-500 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100"
                      data-testid="transcript-toggle-btn"
                      aria-label="Toggle transcript"
                    >
                      {transcriptOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </CollapsibleTrigger>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Edit freely — fix typos or remove filler. Regenerating notes
                  uses this text.
                </p>
                <CollapsibleContent>
                  <Textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder="Your transcript will appear here…"
                    className="mn-scroll mt-4 min-h-[420px] lg:min-h-[520px] rounded-xl border-slate-200 bg-slate-50 text-slate-700 leading-relaxed focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500 resize-none"
                    data-testid="transcript-textarea"
                  />
                </CollapsibleContent>
              </Collapsible>
            </div>
          </section>
        </div>

        {/* Sticky bottom bar for mobile */}
        <div
          className="fixed bottom-4 left-4 right-4 sm:hidden flex items-center gap-2 bg-white border border-slate-200 shadow-lg rounded-2xl p-2 z-30"
          data-testid="mobile-actions-bar"
        >
          <Button
            onClick={handleDocx}
            variant="outline"
            className="flex-1 h-11 rounded-xl border-slate-200"
            data-testid="mobile-download-docx-btn"
          >
            <FileDown className="w-4 h-4 mr-2" /> Word
          </Button>
          <Button
            onClick={handlePdf}
            className="flex-1 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            data-testid="mobile-download-pdf-btn"
          >
            <Download className="w-4 h-4 mr-2" /> PDF
          </Button>
        </div>
      </main>
    </div>
  );
}

const NoteList = ({ title, items, onChange, onRemove, onAdd, testIdPrefix }) => (
  <div className="mt-6" data-testid={`${testIdPrefix}-section`}>
    <div className="flex items-center justify-between">
      <Label className="text-slate-700 font-semibold">{title}</Label>
      <Button
        variant="ghost"
        onClick={onAdd}
        className="h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg text-xs font-semibold"
        data-testid={`${testIdPrefix}-add-btn`}
      >
        + Add
      </Button>
    </div>
    {items.length === 0 ? (
      <div
        className="mt-2 text-sm text-slate-400 italic bg-slate-50 border border-dashed border-slate-200 rounded-xl px-4 py-3"
        data-testid={`${testIdPrefix}-empty`}
      >
        None captured yet — add one manually.
      </div>
    ) : (
      <ul className="mt-3 space-y-2">
        {items.map((item, idx) => (
          <li
            key={`${testIdPrefix}-${idx}`}
            className="flex items-start gap-2 group"
            data-testid={`${testIdPrefix}-row-${idx}`}
          >
            <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
            <Textarea
              value={item}
              onChange={(e) => onChange(idx, e.target.value)}
              rows={1}
              className="min-h-[40px] rounded-lg border-slate-200 bg-white resize-none text-slate-800 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
              data-testid={`${testIdPrefix}-input-${idx}`}
            />
            <button
              onClick={() => onRemove(idx)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 mt-0.5"
              aria-label="Remove item"
              data-testid={`${testIdPrefix}-remove-${idx}`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    )}
  </div>
);
