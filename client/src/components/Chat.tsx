import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChatMessage, ParticipantSummary } from '../types';

interface Props {
  messages: ChatMessage[];
  you: ParticipantSummary | null;
  connected: boolean;
  onSend: (text: string) => void;
}

const MAX_LENGTH = 500;

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Stable, pleasant color per username so different people are easy to tell
// apart at a glance in the message list.
const NAME_COLORS = [
  'text-fuchsia-300',
  'text-indigo-300',
  'text-emerald-300',
  'text-amber-300',
  'text-sky-300',
  'text-rose-300',
  'text-violet-300',
  'text-teal-300',
];
function colorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
}

export default function Chat({ messages, you, connected, onSend }: Props) {
  const [text, setText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);

  // Track whether the user is scrolled to the bottom so we don't yank them down
  // while they're reading earlier messages.
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  // Auto-scroll to newest — synchronously before paint to avoid a flicker.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && atBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // On first mount, jump to the bottom (in case there's join history).
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  const send = () => {
    const trimmed = text.trim();
    if (!trimmed || !connected) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <section className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
        <span>💬 Chat</span>
        {messages.length > 0 && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-slate-300">
            {messages.length}
          </span>
        )}
      </h3>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex h-72 flex-col gap-2.5 overflow-y-auto pr-1 [scrollbar-width:thin]"
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center">
            <span className="text-2xl">👋</span>
            <p className="text-sm text-slate-500">No messages yet — say hi!</p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = you?.userId === m.userId;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                {!mine && (
                  <span className={`px-1 text-xs font-semibold ${colorForName(m.username)}`}>
                    {m.username}
                  </span>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-sm break-words shadow-sm ${
                    mine
                      ? 'rounded-br-md bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white'
                      : 'rounded-bl-md bg-white/10 text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
                <span className="px-1 pt-0.5 text-[10px] text-slate-600">{formatTime(m.timestamp)}</span>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-3 flex items-end gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              send();
            }
          }}
          maxLength={MAX_LENGTH}
          disabled={!connected}
          placeholder={connected ? 'Type a message…' : 'Connecting…'}
          aria-label="Chat message"
          className="w-full min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none transition focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-400/30 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          onClick={send}
          disabled={!connected || !text.trim()}
          aria-label="Send message"
          className="shrink-0 rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-fuchsia-500/20 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100"
        >
          Send
        </button>
      </div>
      {text.length > MAX_LENGTH - 50 && (
        <p className="mt-1 text-right text-[10px] text-slate-500">
          {MAX_LENGTH - text.length} characters left
        </p>
      )}
    </section>
  );
}
