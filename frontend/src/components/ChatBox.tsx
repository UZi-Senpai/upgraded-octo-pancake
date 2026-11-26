"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { clockTime } from "@/lib/format";
import type { Message, User } from "@/lib/types";
import Avatar from "./Avatar";

const POLL_MS = 4000;

export default function ChatBox({ jobId, me, canSend }: { jobId: number; me: User; canSend: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const lastId = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);

  const append = (incoming: Message[]) => {
    if (!incoming.length) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      return [...prev, ...incoming.filter((m) => !seen.has(m.id))];
    });
    lastId.current = Math.max(lastId.current, ...incoming.map((m) => m.id));
  };

  const poll = useCallback(async () => {
    try {
      append(await api<Message[]>(`/jobs/${jobId}/messages?after_id=${lastId.current}`));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [jobId]);

  useEffect(() => {
    poll();
    const t = setInterval(poll, POLL_MS);
    return () => clearInterval(t);
  }, [poll]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      const msg = await api<Message>(`/jobs/${jobId}/messages`, { method: "POST", body: { body } });
      append([msg]);
      setBody("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="card flex h-[520px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-semibold">Messages</h2>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-moss" /> live
        </span>
      </div>

      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-paper/60 px-4 py-4">
        {messages.length === 0 && <p className="py-10 text-center text-sm text-muted">No messages yet. Say hello 👋</p>}
        {messages.map((m) => {
          const mine = m.sender.id === me.id;
          return (
            <div key={m.id} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              {!mine && <Avatar name={m.sender.name} url={m.sender.avatar_url} size={28} />}
              <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "rounded-br-sm bg-ink text-paper" : "rounded-bl-sm border border-line bg-card"}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? "text-paper/50" : "text-muted"}`}>{clockTime(m.created_at)}</p>
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="border-t border-line bg-rust-soft px-4 py-2 text-xs text-rust">{error}</p>}

      {canSend ? (
        <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
          <input
            className="input"
            placeholder="Write a message…"
            value={body}
            maxLength={2000}
            onChange={(e) => setBody(e.target.value)}
          />
          <button className="btn-primary" disabled={sending || !body.trim()}>
            Send
          </button>
        </form>
      ) : (
        <p className="border-t border-line px-4 py-3 text-center text-sm text-muted">This conversation is closed.</p>
      )}
    </div>
  );
}
