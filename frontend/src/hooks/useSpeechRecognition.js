import { useCallback, useEffect, useRef, useState } from "react";

// Wrapper around browser SpeechRecognition API.
// Returns { supported, listening, transcript, interim, start, stop, reset, error }
export const useSpeechRecognition = () => {
  const SpeechRecognition =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
  const supported = Boolean(SpeechRecognition);

  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const wantListeningRef = useRef(false);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!supported) return undefined;
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";

    rec.onresult = (e) => {
      let interimStr = "";
      let finalStr = "";
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const res = e.results[i];
        if (res.isFinal) finalStr += res[0].transcript;
        else interimStr += res[0].transcript;
      }
      if (finalStr) {
        finalTranscriptRef.current =
          (finalTranscriptRef.current + " " + finalStr).replace(/\s+/g, " ").trim();
        setTranscript(finalTranscriptRef.current);
      }
      setInterim(interimStr);
    };

    rec.onerror = (e) => {
      if (e.error && e.error !== "no-speech" && e.error !== "aborted") {
        setError(e.error);
      }
    };

    rec.onend = () => {
      // Auto-restart while user wants to keep listening (Chrome auto-stops after ~1min silence)
      if (wantListeningRef.current) {
        try {
          rec.start();
        } catch {
          /* ignore double-start */
        }
      } else {
        setListening(false);
      }
    };

    recognitionRef.current = rec;
    return () => {
      wantListeningRef.current = false;
      try {
        rec.stop();
      } catch {
        /* noop */
      }
    };
  }, [supported, SpeechRecognition]);

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    setError(null);
    wantListeningRef.current = true;
    try {
      recognitionRef.current.start();
      setListening(true);
    } catch {
      /* already started */
    }
  }, []);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
    setInterim("");
  }, []);

  const reset = useCallback(() => {
    finalTranscriptRef.current = "";
    setTranscript("");
    setInterim("");
    setError(null);
  }, []);

  return { supported, listening, transcript, interim, start, stop, reset, error };
};
