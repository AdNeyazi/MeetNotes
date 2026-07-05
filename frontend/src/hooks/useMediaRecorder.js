import { useCallback, useRef, useState } from "react";

// Manages getUserMedia + MediaRecorder for audio (or audio+video).
export const useMediaRecorder = () => {
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const mimeRef = useRef("");

  const [state, setState] = useState("idle"); // idle | recording | paused
  const [permissionError, setPermissionError] = useState(null);

  const start = useCallback(async ({ video = false } = {}) => {
    setPermissionError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video ? { width: 1280, height: 720 } : false,
      });
      streamRef.current = stream;

      // pick a supported mime
      const candidates = video
        ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
        : ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
      const chosen =
        candidates.find(
          (m) =>
            typeof MediaRecorder !== "undefined" &&
            MediaRecorder.isTypeSupported &&
            MediaRecorder.isTypeSupported(m),
        ) || "";
      mimeRef.current = chosen;

      const recorder = chosen
        ? new MediaRecorder(stream, { mimeType: chosen })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(1000);
      recorderRef.current = recorder;
      setState("recording");
      return stream;
    } catch (err) {
      setPermissionError(
        err && err.name === "NotAllowedError"
          ? "Microphone / camera permission denied. Please allow access in your browser and try again."
          : (err && err.message) || "Could not access recording devices.",
      );
      throw err;
    }
  }, []);

  const pause = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.pause();
      setState("paused");
    }
  }, []);

  const resume = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === "paused") {
      recorderRef.current.resume();
      setState("recording");
    }
  }, []);

  const stop = useCallback(
    () =>
      new Promise((resolve) => {
        const rec = recorderRef.current;
        if (!rec) {
          resolve(null);
          return;
        }
        rec.onstop = () => {
          const mime = mimeRef.current || (rec.mimeType ?? "audio/webm");
          const blob = new Blob(chunksRef.current, { type: mime });
          const stream = streamRef.current;
          if (stream) stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
          recorderRef.current = null;
          setState("idle");
          resolve({ blob, mimeType: mime });
        };
        try {
          rec.stop();
        } catch {
          resolve(null);
        }
      }),
    [],
  );

  const getStream = useCallback(() => streamRef.current, []);

  return { state, permissionError, start, pause, resume, stop, getStream };
};
