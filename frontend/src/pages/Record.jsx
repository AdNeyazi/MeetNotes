import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Mic,
  Video,
  Pause,
  Play,
  Square,
  AlertTriangle,
  Info,
} from "lucide-react";
import { Header } from "@/components/Header";
import { PulseDot, Waveform } from "@/components/RecordingIndicator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useMediaRecorder } from "@/hooks/useMediaRecorder";
import { createSession, setSessionBlob } from "@/lib/storage";
import { summarizeTranscript, formatDuration } from "@/lib/summarize";
import { formatApiError } from "@/lib/api";

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function Record() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [participants, setParticipants] = useState("");
  const [date, setDate] = useState(todayISO());
  const [videoOn, setVideoOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const videoRef = useRef(null);
  const transcriptScrollRef = useRef(null);
  const startTimeRef = useRef(null);
  const pausedAccumRef = useRef(0);
  const pausedAtRef = useRef(null);

  const speech = useSpeechRecognition();
  const media = useMediaRecorder();

  const isRecording = media.state === "recording";
  const isPaused = media.state === "paused";
  const isIdle = media.state === "idle";

  // Timer tick
  useEffect(() => {
    if (isIdle) return undefined;
    const id = setInterval(() => {
      if (isPaused) return;
      const now = Date.now();
      setElapsed(
        Math.floor((now - startTimeRef.current - pausedAccumRef.current) / 1000),
      );
    }, 250);
    return () => clearInterval(id);
  }, [isIdle, isPaused]);

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop =
        transcriptScrollRef.current.scrollHeight;
    }
  }, [speech.transcript, speech.interim]);

  // Bind video preview stream
  useEffect(() => {
    const stream = media.getStream();
    if (videoOn && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [media, videoOn, isRecording]);

  const handleStart = async () => {
    if (!title.trim()) {
      toast.error("Please add a meeting title before recording.");
      return;
    }
    setStarting(true);
    try {
      const stream = await media.start({ video: videoOn });
      if (videoOn && videoRef.current) videoRef.current.srcObject = stream;
      speech.reset();
      if (speech.supported) speech.start();
      startTimeRef.current = Date.now();
      pausedAccumRef.current = 0;
      pausedAtRef.current = null;
      setElapsed(0);
      toast.success("Recording started");
    } catch {
      // permission error is shown in the panel
    } finally {
      setStarting(false);
    }
  };

  const handlePauseResume = () => {
    if (isRecording) {
      media.pause();
      pausedAtRef.current = Date.now();
      speech.stop();
      toast.info("Paused");
    } else if (isPaused) {
      if (pausedAtRef.current)
        pausedAccumRef.current += Date.now() - pausedAtRef.current;
      pausedAtRef.current = null;
      media.resume();
      if (speech.supported) speech.start();
      toast.info("Resumed");
    }
  };

  const handleStop = async () => {
    if (isIdle) return;
    setStopping(true);
    speech.stop();
    const result = await media.stop();
    const finalTranscript = (speech.transcript || "").trim();
    const notes = summarizeTranscript(finalTranscript);
    const durationSec = elapsed;
    const draft = {
      title: title.trim() || "Untitled meeting",
      participants: participants.trim(),
      date,
      mode: videoOn ? "video" : "audio",
      durationSec,
      durationLabel: formatDuration(durationSec),
      transcript: finalTranscript,
      notes,
    };
    try {
      const saved = await createSession(draft);
      if (result && result.blob) {
        setSessionBlob(saved.id, result.blob, result.mimeType);
      }
      toast.success("Recording saved");
      navigate(`/review/${saved.id}`);
    } catch (err) {
      toast.error(formatApiError(err));
      setStopping(false);
    }
  };

  const canRecord = isIdle;
  const transcriptDisplay = useMemo(() => {
    const finals = speech.transcript;
    const int = speech.interim;
    return { finals, int };
  }, [speech.transcript, speech.interim]);

  return (
    <div className="min-h-screen">
      <Header>
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl"
          data-testid="back-to-dashboard-btn"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Dashboard
        </Button>
      </Header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 mn-fade-in">
        {!speech.supported && (
          <div
            className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800"
            data-testid="speech-unsupported-banner"
          >
            <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              Live transcription isn&apos;t supported in this browser (try
              Chrome or Edge). Recording will still work — you can paste or type
              notes manually on the review screen.
            </div>
          </div>
        )}

        {media.permissionError && (
          <div
            className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700"
            data-testid="permission-error-banner"
          >
            <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="text-sm">{media.permissionError}</div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* ------- Left: Metadata + controls ------- */}
          <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <p className="text-xs font-semibold text-blue-600 tracking-wide uppercase">
              Session details
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              New recording
            </h2>

            <div className="mt-6 space-y-5">
              <div>
                <Label
                  htmlFor="title"
                  className="text-slate-700 font-medium mb-1.5 block"
                >
                  Meeting title
                </Label>
                <Input
                  id="title"
                  placeholder="e.g. Product discovery — Acme Corp"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={!canRecord}
                  className="h-11 rounded-xl border-slate-200 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
                  data-testid="meeting-title-input"
                />
              </div>
              <div>
                <Label
                  htmlFor="participants"
                  className="text-slate-700 font-medium mb-1.5 block"
                >
                  Participants
                </Label>
                <Input
                  id="participants"
                  placeholder="e.g. Jane Doe (client), John (PM)"
                  value={participants}
                  onChange={(e) => setParticipants(e.target.value)}
                  disabled={!canRecord}
                  className="h-11 rounded-xl border-slate-200 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
                  data-testid="participants-input"
                />
              </div>
              <div>
                <Label
                  htmlFor="date"
                  className="text-slate-700 font-medium mb-1.5 block"
                >
                  Date
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  disabled={!canRecord}
                  className="h-11 rounded-xl border-slate-200 focus-visible:ring-blue-200 focus-visible:ring-2 focus-visible:border-blue-500"
                  data-testid="meeting-date-input"
                />
              </div>

              <div
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                data-testid="video-toggle-wrapper"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600">
                    {videoOn ? (
                      <Video className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {videoOn ? "Audio + Video" : "Audio only"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {videoOn
                        ? "Camera preview shown to the right"
                        : "Uses your microphone"}
                    </div>
                  </div>
                </div>
                <Switch
                  checked={videoOn}
                  onCheckedChange={setVideoOn}
                  disabled={!canRecord}
                  data-testid="video-mode-switch"
                />
              </div>

              <div className="flex items-start gap-2 text-xs text-slate-500 leading-relaxed">
                <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                <span>
                  Everything is processed in your browser. Nothing is uploaded
                  to a server.
                </span>
              </div>
            </div>
          </section>

          {/* ------- Right: Live view ------- */}
          <section className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                  Live capture
                </p>
                <div
                  className="font-mono text-5xl sm:text-6xl font-semibold tracking-tighter text-slate-900 mt-1"
                  data-testid="recording-timer"
                >
                  {formatDuration(elapsed)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isRecording && <PulseDot label="Recording" />}
                {isPaused && (
                  <div
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wide"
                    data-testid="paused-indicator"
                  >
                    Paused
                  </div>
                )}
                <Waveform active={isRecording} />
              </div>
            </div>

            {/* Video preview */}
            {videoOn && (
              <div
                className="mt-6 aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200"
                data-testid="video-preview-wrapper"
              >
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Live transcript */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                  Live transcript
                </div>
                {speech.error && (
                  <div className="text-xs text-red-500" data-testid="speech-error">
                    Speech error: {speech.error}
                  </div>
                )}
              </div>
              <div
                ref={transcriptScrollRef}
                className="mn-scroll bg-slate-50 border border-slate-200 rounded-2xl p-5 h-64 sm:h-72 overflow-y-auto text-slate-700 leading-relaxed"
                data-testid="live-transcript"
              >
                {transcriptDisplay.finals || transcriptDisplay.int ? (
                  <>
                    <span>{transcriptDisplay.finals}</span>{" "}
                    <span className="text-slate-400 italic">
                      {transcriptDisplay.int}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-400 italic">
                    {isIdle
                      ? "Hit Record and start talking — your words will appear here."
                      : "Listening…"}
                  </span>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {isIdle && (
                <Button
                  onClick={handleStart}
                  disabled={starting}
                  className="h-14 px-8 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold shadow-md text-base"
                  data-testid="start-recording-btn"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-white mr-3" />
                  {starting ? "Preparing…" : "Start Recording"}
                </Button>
              )}
              {!isIdle && (
                <>
                  <Button
                    onClick={handlePauseResume}
                    variant="outline"
                    className="h-12 px-5 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
                    data-testid="pause-resume-btn"
                  >
                    {isPaused ? (
                      <>
                        <Play className="w-4 h-4 mr-2" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4 mr-2" /> Pause
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleStop}
                    disabled={stopping}
                    className="h-12 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                    data-testid="stop-recording-btn"
                  >
                    <Square className="w-4 h-4 mr-2 fill-current" />
                    {stopping ? "Saving…" : "Stop & Generate Notes"}
                  </Button>
                </>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
