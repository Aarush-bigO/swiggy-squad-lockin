"use client";

import React, { useState, useRef } from "react";
import { Mic, MicOff, Send, Volume2, VolumeX, X, Sparkles, Terminal, Radio } from "lucide-react";
import { VoiceMessage } from "@/lib/types";

interface VoiceCopilotDockProps {
  isOpen: boolean;
  onClose: () => void;
  messages: VoiceMessage[];
  onSubmitCommand: (text: string) => void;
  ttsEnabled: boolean;
  onToggleTts: () => void;
  workflowStep: string;
  selectedVoiceName: string;
  onSelectVoiceName: (name: string) => void;
  speaking: boolean;
}

const QUICK_PROMPTS = [
  "8 friends ke liye 2400 mein party plan banao",
  "Sagar Gaire mein 6 log ka 8 PM table lock karo",
  "Aaj mess skip deals dikhao",
  "Bapu Ki Kutia ka portion review dikhao",
  "Add 2 Paneer Tikka to cart",
];

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/**
 * Selects the warmest, most natural non-robotic voice available in the browser.
 * Avoids mechanical macOS fallback voices (e.g. Fred/Albert/Daniel compact) when Chrome/Google Neural voices exist.
 */
export function pickBestNaturalVoice(
  voices: SpeechSynthesisVoice[],
  preferredName?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName);
    if (exact) return exact;
  }

  const priorityKeywords = [
    "Google UK English Female",
    "Google US English",
    "Google हिन्दी",
    "Neerja",
    "Heera",
    "Veena",
    "Rishi",
    "Isha",
    "Sangeeta",
    "Karen",
    "Moira",
    "Samantha",
  ];

  for (const kw of priorityKeywords) {
    const match = voices.find((v) => v.name.toLowerCase().includes(kw.toLowerCase()));
    if (match) return match;
  }

  return (
    voices.find((v) => !v.localService && v.lang.startsWith("en")) ||
    voices.find((v) => v.lang === "en-IN") ||
    voices.find((v) => v.lang.startsWith("en")) ||
    voices[0]
  );
}

export default function VoiceCopilotDock({
  isOpen,
  onClose,
  messages,
  onSubmitCommand,
  ttsEnabled,
  onToggleTts,
  workflowStep,
  selectedVoiceName,
  onSelectVoiceName,
  speaking,
}: VoiceCopilotDockProps) {
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const recRef = useRef<BrowserSpeechRecognition | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.startsWith("en") || v.lang.startsWith("hi"));
      if (list.length > 0) setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      recRef.current?.stop();
    };
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const startVoiceRecognition = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicNote("Browser speech recognition unavailable — type or tap any prompt below.");
      return;
    }

    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    setMicNote(null);
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript.trim()) {
        onSubmitCommand(transcript.trim());
      }
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
      setMicNote("Mic permission needed or quiet audio — tap a prompt or type below.");
    };
    rec.onend = () => setListening(false);

    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSubmitCommand(input.trim());
    setInput("");
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[94vw] max-w-md bg-white rounded-3xl border border-[#FF5200]/25 shadow-2xl overflow-hidden flex flex-col max-h-[84vh]">
      {/* Warm Orange Header (Zero Harsh Black) */}
      <div className="bg-gradient-to-r from-[#FF5200] to-[#FF7733] text-white px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-2xl bg-white text-[#FF5200] flex items-center justify-center shadow-xs ${speaking ? "animate-pulse" : ""}`}>
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight flex items-center gap-1.5">
              <span>Squad Voice MCP Agent</span>
              {speaking && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/25 text-[9px] font-bold">
                  <Radio className="w-2.5 h-2.5 animate-ping" /> Speaking
                </span>
              )}
            </div>
            <div className="text-[10px] text-white/90">
              VideoSDK + Swiggy MCP Architecture · Gemini Leda Ready
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleTts}
            aria-label={ttsEnabled ? "Mute Voice Output" : "Enable Voice Output"}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition cursor-pointer"
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={onClose}
            aria-label="Close Voice Agent"
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live MCP Workflow Strip + Neural Voice Selector */}
      <div className="px-3.5 py-2 bg-[#FFEDE3]/70 border-b border-[#FF5200]/15 flex items-center justify-between gap-2 text-[10px]">
        <span className="font-bold text-[#FF5200] truncate">{workflowStep}</span>
        {availableVoices.length > 0 && (
          <select
            id="voice-neural-select"
            name="voiceNeuralSelect"
            aria-label="Select Natural Voice"
            value={selectedVoiceName}
            onChange={(e) => onSelectVoiceName(e.target.value)}
            className="max-w-[130px] rounded-lg border border-[#FF5200]/25 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#02060C] cursor-pointer truncate"
          >
            <option value="">Auto Neural Voice</option>
            {availableVoices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Conversation History */}
      <div className="p-3.5 overflow-y-auto space-y-3 flex-1 bg-[#FAFAFA] min-h-[210px]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-[#FF5200] text-white font-semibold"
                  : "bg-white border border-black/10 text-[#02060C] shadow-2xs"
              }`}
            >
              {m.text}
            </div>
            {m.toolCalled && (
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-[#1BA672] px-2 py-0.5 rounded bg-[#1BA672]/10">
                <Terminal className="w-2.5 h-2.5" /> MCP: {m.toolCalled}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Quick Chips */}
      <div className="px-3 py-2 bg-white border-t border-black/5 flex gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => onSubmitCommand(q)}
            className="px-2.5 py-1 rounded-full bg-[#FFEDE3] hover:bg-[#FF5200] text-[#FF5200] hover:text-white text-[10px] font-bold whitespace-nowrap transition cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {micNote && (
        <div className="px-3 py-1.5 bg-amber-50 text-amber-800 text-[10px] font-medium border-t border-amber-100">
          {micNote}
        </div>
      )}

      {/* Input + Mic */}
      <form
        onSubmit={handleSend}
        className="p-3 bg-white border-t border-black/10 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={startVoiceRecognition}
          className={`p-2.5 rounded-xl text-white transition cursor-pointer shrink-0 ${
            listening
              ? "bg-rose-600 animate-pulse"
              : "bg-[#FF5200] hover:bg-[#e54900]"
          }`}
          title="Speak in English or Hinglish"
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          id="voice-command-input"
          name="voiceCommand"
          aria-label="Type or speak command"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Listening..." : "Speak or type command (Hinglish works)..."}
          className="flex-1 rounded-xl border border-black/15 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5200]"
        />

        <button
          type="submit"
          aria-label="Send Voice Command"
          className="p-2.5 rounded-xl bg-[#1BA672] hover:bg-[#169162] text-white transition cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
