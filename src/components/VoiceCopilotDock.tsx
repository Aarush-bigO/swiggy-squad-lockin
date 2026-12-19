"use client";

import React, { useState, useRef } from "react";
import { Mic, MicOff, Send, Volume2, VolumeX, X, Sparkles, Terminal } from "lucide-react";
import { VoiceMessage } from "@/lib/types";

interface VoiceCopilotDockProps {
  isOpen: boolean;
  onClose: () => void;
  messages: VoiceMessage[];
  onSubmitCommand: (text: string) => void;
  ttsEnabled: boolean;
  onToggleTts: () => void;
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

export default function VoiceCopilotDock({
  isOpen,
  onClose,
  messages,
  onSubmitCommand,
  ttsEnabled,
  onToggleTts,
}: VoiceCopilotDockProps) {
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recRef = useRef<BrowserSpeechRecognition | null>(null);

  if (!isOpen) return null;

  const startVoiceRecognition = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicNote("Browser speech recognition unavailable — type or click any quick prompt below.");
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
      setMicNote("Mic permission denied or quiet input — tap a prompt below or type.");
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
    <div className="fixed bottom-4 right-4 z-50 w-[94vw] max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
      {/* Header */}
      <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#FF5200] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight">
              Swiggy Voice MCP Concierge
            </div>
            <div className="text-[10px] text-slate-300">
              Speech-to-Intent · Cart, Budget, Dineout & Reviews
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleTts}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
            title={ttsEnabled ? "Mute Voice Output" : "Enable Voice Output"}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4 text-[#0EAF79]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="p-3.5 overflow-y-auto space-y-3 flex-1 bg-slate-50 min-h-[210px]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-[#FF5200] text-white font-semibold"
                  : "bg-white border border-slate-200 text-slate-800 shadow-2xs"
              }`}
            >
              {m.text}
            </div>
            {m.toolCalled && (
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-[#0EAF79] px-2 py-0.5 rounded bg-[#0EAF79]/10">
                <Terminal className="w-2.5 h-2.5" /> MCP: {m.toolCalled}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Quick Chips */}
      <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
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
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={startVoiceRecognition}
          className={`p-2.5 rounded-xl text-white transition cursor-pointer shrink-0 ${
            listening
              ? "bg-rose-600 animate-pulse"
              : "bg-slate-900 hover:bg-[#FF5200]"
          }`}
          title="Speak in English or Hinglish"
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Listening..." : "Speak or type command (Hinglish works)..."}
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5200]"
        />

        <button
          type="submit"
          className="p-2.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white transition cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
