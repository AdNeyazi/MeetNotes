export const PulseDot = ({ label = "Recording", testId = "recording-dot" }) => (
  <div
    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 border border-red-100"
    data-testid={testId}
  >
    <span className="mn-pulse-dot w-2.5 h-2.5 rounded-full bg-red-500" />
    <span className="text-xs font-semibold text-red-600 tracking-wide uppercase">
      {label}
    </span>
  </div>
);

export const Waveform = ({ active }) => (
  <div
    className="flex items-end gap-1 h-8"
    aria-hidden="true"
    data-testid="waveform"
  >
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <span
        key={i}
        className={`w-1.5 rounded-full ${active ? "bg-blue-500 mn-bar" : "bg-slate-300"}`}
        style={{
          height: "100%",
          animationDelay: `${(i * 90) % 700}ms`,
        }}
      />
    ))}
  </div>
);
