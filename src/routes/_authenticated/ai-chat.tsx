import { createFileRoute } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, Sparkles, Send, Loader2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ai-chat")({
  head: () => ({
    meta: [
      { title: "Nova AI Chat \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Ask Nova AI anything about Indian stocks, sectors and markets." },
      { property: "og:title", content: "Nova AI Chat \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Ask Nova AI anything about Indian stocks, sectors and markets." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/ai-chat" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Nova AI Chat \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Ask Nova AI anything about Indian stocks, sectors and markets." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/ai-chat" }],
  }),
  head: () => ({ meta: [{ title: "AI Chat — Nova Insights" }] }),
  component: AIChatPage,
});

const SUGGESTIONS = [
  "Analyze RELIANCE — bull vs bear case in 5 bullets",
  "Which IT largecaps look cheapest right now?",
  "Explain today's NIFTY setup and key levels",
  "Draft a covered-call strategy on TATAMOTORS",
  "What sectors typically benefit if RBI cuts rates?",
];

const INITIAL: UIMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    parts: [
      {
        type: "text",
        text: "👋 Hi — I'm **Nova AI**. Ask me anything about Indian markets: stocks, sectors, options, macro, or strategy. I'll give you a concise, actionable answer.",
      },
    ],
  },
];

function AIChatPage() {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, error, stop } = useChat({
    messages: INITIAL,
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const isLoading = status === "submitted" || status === "streaming";

  const send = (text: string) => {
    const q = text.trim();
    if (!q || isLoading) return;
    sendMessage({ text: q });
    setInput("");
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col p-6">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <MessageSquare className="size-7 text-primary" /> AI Chat
          </h1>
          <p className="text-sm text-muted-foreground">
            Powered by Nova AI · answers to any market question with full context.
          </p>
        </div>
        {isLoading && (
          <Button variant="outline" size="sm" onClick={stop} className="gap-1">
            <Loader2 className="size-3.5 animate-spin" /> Stop
          </Button>
        )}
      </header>

      <Card className="glass-panel flex flex-1 flex-col overflow-hidden p-4">
        <div className="flex-1 space-y-4 overflow-y-auto pr-2">
          {messages.map((m) => {
            const text = m.parts
              .map((p) => (p.type === "text" ? p.text : ""))
              .join("");
            return (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role !== "user" && (
                  <div className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent">
                    <Sparkles className="size-3.5 text-primary-foreground" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60"
                  }`}
                >
                  {m.role === "user" ? (
                    <div className="whitespace-pre-wrap">{text}</div>
                  ) : (
                    <div className="prose prose-sm prose-invert max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5 prose-headings:font-display">
                      <ReactMarkdown>{text || "…"}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {isLoading && (
            <div className="flex gap-3">
              <div className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent">
                <Sparkles className="size-3.5 text-primary-foreground animate-pulse" />
              </div>
              <div className="rounded-2xl bg-muted/60 px-4 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin inline mr-1.5" /> Thinking…
              </div>
            </div>
          )}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-bear/40 bg-bear/10 p-3 text-sm">
              <AlertCircle className="size-4 mt-0.5 text-bear shrink-0" />
              <div>
                <div className="font-semibold text-bear">AI error</div>
                <div className="text-xs text-muted-foreground">{error.message}</div>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs hover:border-primary/40 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mt-3 flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Nova AI anything about the markets…"
            disabled={isLoading}
          />
          <Button type="submit" disabled={isLoading || !input.trim()} className="gap-1">
            <Send className="size-4" /> Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
