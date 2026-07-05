// Rule-based transcript summarizer — runs fully client-side.
// Produces { requirements: string[], actionItems: string[] }.

const ACTION_PATTERNS = [
  /\b(?:we|i|you|they|he|she)\s+(?:need to|have to|should|must|will|are going to|plan to|are supposed to)\b/i,
  /\b(?:action item|todo|to-do|to do|follow[- ]?up|next step|assign(?:ed)? to|owner)\b/i,
  /\b(?:let's|let us|lets)\b/i,
  /\b(?:by (?:tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|end of (?:week|day|month)))\b/i,
  /\b(?:deadline|due date|due by)\b/i,
];

const REQUIREMENT_PATTERNS = [
  /\b(?:requirement|require(?:s|d)?|need(?:s)?|must have|should have|it should|it must|feature|scope|deliverable)\b/i,
  /\b(?:the (?:app|system|product|platform|tool|feature))\b/i,
  /\b(?:user(?:s)? (?:want|need|expect|should be able to)|customer (?:want|need|expect))\b/i,
];

const splitSentences = (text) => {
  if (!text || !text.trim()) return [];
  const cleaned = text.replace(/\s+/g, " ").trim();
  const parts = cleaned
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    .flatMap((s) => s.split(/\n+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts;
};

const dedupe = (arr) => {
  const seen = new Set();
  const out = [];
  for (const s of arr) {
    const k = s.toLowerCase().replace(/\s+/g, " ").trim();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(s);
    }
  }
  return out;
};

const clean = (s) => {
  let t = s.trim();
  t = t.replace(/^(?:so|ok(?:ay)?|well|um|uh|like|you know|right)[,.\s-]+/i, "");
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (!/[.!?]$/.test(t)) t += ".";
  return t;
};

export const summarizeTranscript = (transcript) => {
  const sentences = splitSentences(transcript);
  const requirements = [];
  const actionItems = [];

  for (const s of sentences) {
    if (s.split(" ").length < 3) continue;
    if (ACTION_PATTERNS.some((r) => r.test(s))) {
      actionItems.push(clean(s));
      continue;
    }
    if (REQUIREMENT_PATTERNS.some((r) => r.test(s))) {
      requirements.push(clean(s));
    }
  }

  // Fallback: if nothing detected, surface the longest, most informative sentences as key points
  let reqs = dedupe(requirements).slice(0, 12);
  let acts = dedupe(actionItems).slice(0, 12);

  if (reqs.length === 0 && acts.length === 0 && sentences.length > 0) {
    reqs = dedupe(
      sentences
        .slice()
        .sort((a, b) => b.length - a.length)
        .slice(0, 5)
        .map(clean),
    );
  }

  return { requirements: reqs, actionItems: acts };
};

export const formatDuration = (totalSec) => {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n) => n.toString().padStart(2, "0");
  return hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
};
