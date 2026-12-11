'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/**
 * Reliable voice-to-text button powered by the browser's Web Speech API.
 * - Explicitly requests mic permission via getUserMedia when supported
 * - Shows LIVE interim transcript word-by-word while speaking
 * - Commits final phrases directly into the parent input via onTranscript
 */
export function VoiceDictateButton({
  onTranscript,
  label = 'Speak answer',
  className,
}: {
  onTranscript: (text: string) => void;
  label?: string;
  className?: string;
}) {
  const [supported, setSupported] = useState<boolean>(true);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [hint, setHint] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const committedInterimRef = useRef('');

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const stopMicStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
      stopMicStream();
    };
  }, []);

  async function toggleListening() {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      // If user clicked Stop before engine finalized the last phrase, commit it
      if (committedInterimRef.current.trim()) {
        onTranscriptRef.current(committedInterimRef.current.trim());
        committedInterimRef.current = '';
      }
      stopMicStream();
      setListening(false);
      setInterimText('');
      setHint('');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      setHint('Voice input requires Chrome, Edge, or Safari.');
      return;
    }

    setHint('Requesting microphone access…');

    // Explicitly trigger browser mic permission prompt if getUserMedia is available
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
      } catch {
        setListening(false);
        setHint('Microphone blocked — please allow mic access in your browser address bar.');
        return;
      }
    }

    try {
      const recognition = new Ctor();
      recognition.lang = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
      recognition.continuous = true;
      recognition.interimResults = true;
      committedInterimRef.current = '';

      recognition.onstart = () => {
        setListening(true);
        setHint('Listening… speak naturally, then click Stop.');
      };

      recognition.onresult = (event) => {
        let finalChunk = '';
        let liveInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalChunk += text + ' ';
          } else {
            liveInterim += text;
          }
        }

        if (finalChunk.trim()) {
          committedInterimRef.current = '';
          setInterimText('');
          onTranscriptRef.current(finalChunk.trim());
        } else {
          committedInterimRef.current = liveInterim;
          setInterimText(liveInterim);
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        setInterimText('');
        stopMicStream();
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setHint('Microphone blocked — allow mic access in your browser address bar.');
        } else if (event.error === 'no-speech') {
          setHint('No speech detected — tap Speak and try again closer to the mic.');
        } else if (event.error === 'audio-capture') {
          setHint('No microphone found on this device.');
        } else {
          setHint(`Voice stopped (${event.error || 'unknown'}). Try again or type.`);
        }
      };

      recognition.onend = () => {
        if (committedInterimRef.current.trim()) {
          onTranscriptRef.current(committedInterimRef.current.trim());
          committedInterimRef.current = '';
        }
        setListening(false);
        setInterimText('');
        stopMicStream();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      stopMicStream();
      setHint('Could not start voice input. Try refreshing or using Chrome/Edge.');
    }
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="inline-flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void toggleListening()}
          disabled={!supported}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
            listening
              ? 'border-[#F43F5E] bg-[#FFF1F2] text-[#BE123C] shadow-sm'
              : 'border-[#D4C0FA] bg-[#F5F0FE] text-[#4B3984] hover:bg-[#EBE1FD]',
            className
          )}
        >
          {listening ? (
            <>
              <span className="flex items-center gap-0.5" aria-hidden="true">
                <span className="h-2.5 w-0.5 rounded-full bg-[#E11D48] animate-pulse" />
                <span className="h-3.5 w-0.5 rounded-full bg-[#E11D48] animate-pulse" />
                <span className="h-2 w-0.5 rounded-full bg-[#E11D48] animate-pulse" />
              </span>
              <Square className="h-3 w-3 fill-current" />
              <span>Stop & insert</span>
            </>
          ) : supported ? (
            <>
              <Mic className="h-3.5 w-3.5" />
              <span>{label}</span>
            </>
          ) : (
            <>
              <MicOff className="h-3.5 w-3.5" />
              <span>Voice unavailable</span>
            </>
          )}
        </button>
        {hint && <span className="text-[11px] font-medium text-[#666670]">{hint}</span>}
      </div>

      {listening && interimText && (
        <div className="max-w-md rounded-lg border border-[#FECDD3] bg-[#FFF8F9] px-3 py-1.5 text-xs italic text-[#9F1239]">
          Hearing: “{interimText}”
        </div>
      )}
    </div>
  );
}

/**
 * Generates friendly 1-tap answer options tailored to the question topic
 * so clients can respond accurately in 1 second instead of typing paragraphs.
 */
export function getQuickSuggestions(category: string, text: string): string[] {
  const combined = `${category} ${text}`.toLowerCase();

  if (/page|screen|section/.test(combined)) {
    return [
      '1–3 pages (Landing / simple site)',
      '4–6 pages (Home, About, Services, Contact)',
      '7+ pages with shop or dashboard',
      'Not sure yet — please recommend',
    ];
  }
  if (/deadline|timeline|launch|date|when/.test(combined)) {
    return [
      'Flexible (no strict deadline)',
      'Within 2–3 weeks',
      'Within 4–6 weeks',
      'Within 2–3 months',
    ];
  }
  if (/budget|price|cost|spend/.test(combined)) {
    return [
      'Under $1,000',
      '$1,000 – $3,000',
      '$3,000 – $7,500',
      '$7,500+ (open to quote)',
    ];
  }
  if (/content|photo|image|copy|logo|text/.test(combined)) {
    return [
      'I will provide all text, logo & photos',
      'I have a logo, need help with text/photos',
      'Please use clean placeholder content for now',
      'Let’s discuss content together',
    ];
  }
  if (/design|modern|look|style|brand|colou?r|attractive|clean|simple/.test(combined)) {
    return [
      'Clean & minimalist (lots of white space)',
      'Bold & colorful with strong visuals',
      'Warm & friendly / approachable brand feel',
      'I have reference websites to share',
    ];
  }
  if (/audience|customer|buyer|user/.test(combined)) {
    return [
      'Everyday consumers (B2C)',
      'Local customers in my area',
      'Businesses & teams (B2B)',
      'Both individuals and businesses',
    ];
  }
  if (/feature|checkout|cart|payment|login|day one|phase/.test(combined)) {
    return [
      'Basic browsing + contact/inquiry form',
      'Online payments & checkout on day one',
      'User accounts & login required',
      'Start simple now, add advanced features later',
    ];
  }
  if (/done|complete|sign[\s-]?off|acceptance|ready/.test(combined)) {
    return [
      'Works smoothly on mobile and desktop',
      'All agreed pages & forms tested live',
      'Payments/checkout tested end-to-end',
      'Looks great & approved by my team',
    ];
  }

  return [
    'Yes, please include this at launch',
    'Keep it simple for version 1',
    'Not needed right now (later phase)',
    'I have a quick preference — let me explain',
  ];
}
