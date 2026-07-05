// Session model in API is snake_case (owner_id, duration_sec, notes.action_items).
// Frontend prefers camelCase (durationSec, notes.actionItems). These helpers translate.
import { api } from "@/lib/api";

const fromApi = (s) => ({
  id: s.id,
  ownerId: s.owner_id,
  title: s.title,
  participants: s.participants,
  date: s.date,
  mode: s.mode,
  durationSec: s.duration_sec,
  durationLabel: s.duration_label,
  transcript: s.transcript,
  notes: {
    requirements: s.notes?.requirements || [],
    actionItems: s.notes?.action_items || [],
  },
  createdAt: s.created_at,
  updatedAt: s.updated_at,
});

const toApi = (s) => {
  const out = {};
  if (s.title !== undefined) out.title = s.title;
  if (s.participants !== undefined) out.participants = s.participants;
  if (s.date !== undefined) out.date = s.date;
  if (s.mode !== undefined) out.mode = s.mode;
  if (s.durationSec !== undefined) out.duration_sec = s.durationSec;
  if (s.durationLabel !== undefined) out.duration_label = s.durationLabel;
  if (s.transcript !== undefined) out.transcript = s.transcript;
  if (s.notes !== undefined) {
    out.notes = {
      requirements: s.notes.requirements || [],
      action_items: s.notes.actionItems || [],
    };
  }
  return out;
};

export const listSessions = async () => {
  const { data } = await api.get("/sessions");
  return data.map(fromApi);
};

export const getSession = async (id) => {
  const { data } = await api.get(`/sessions/${id}`);
  return fromApi(data);
};

export const createSession = async (session) => {
  const { data } = await api.post("/sessions", toApi(session));
  return fromApi(data);
};

export const updateSession = async (id, patch) => {
  const { data } = await api.patch(`/sessions/${id}`, toApi(patch));
  return fromApi(data);
};

export const deleteSession = async (id) => {
  await api.delete(`/sessions/${id}`);
};

// --- In-memory Blob store (survives navigation within tab session only) ---
const blobs = new Map();

export const setSessionBlob = (id, blob, mimeType) => {
  const url = URL.createObjectURL(blob);
  blobs.set(id, { blob, url, mimeType });
  return url;
};

export const getSessionBlob = (id) => blobs.get(id) || null;

export const clearSessionBlob = (id) => {
  const entry = blobs.get(id);
  if (entry) URL.revokeObjectURL(entry.url);
  blobs.delete(id);
};
