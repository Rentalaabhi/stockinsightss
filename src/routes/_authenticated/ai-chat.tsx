import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, Sparkles, Send } from "lucide-react";
import { findStock, STOCKS } from "@/lib/market-data";

export const Route = createFileRoute("/_authenticated/ai-chat")({
  component: AIChatPage,
});

type Msg = { role: "user" | "ai"; text: string };

const SUGGESTIONS = [
  "Analyze RELIANCE valuation",
  "Top 3 IT stocks by AI score",
  "Risk on TATAMOTORS",
  "Outlook for BANKNIFTY",
];

function answer(q: string): string {
  const lower = q.toLowerCase();
  const sym = STOCKS.find((s) => lower.includes(s.symbol.toLowerCase()) || lower.includes(s.name.toLowerCase().split(" ")[0].toLowerCase()));
  if (sym) {
    const s = findStock(sym.symbol)!;
    return `${s.name} (${s.symbol}) trades at ₹${s.price.toFixed(2)} (${s.changePct >= 0 ? "+" : ""}${s.changePct.toFixed(2)}%). AI rating: ${s.aiRating} with ${s.buyProb}% buy conviction. Key scores — Quality ${s.scores.quality}, Growth ${s.scores.growth}, Risk ${s.scores.risk}. P/E ${s.pe.toFixed(1)}, ROE ${s.roe.toFixed(1)}%. ${s.scores.risk > 50 ? "Elevated risk — size positions cautiously." : "Risk profile looks contained."}`;
  }
  if (lower.includes("it ")) {
    const top = STOCKS.filter((s) => s.sector === "IT").sort((a, b) => b.buyProb - a.buyProb).slice(0, 3);
    return `Top IT picks: ${top.map((t) => `${t.symbol} (${t.buyProb}% buy)`).join(", ")}. IT sector leadership rotating back as USD weakens and BFSI tech budgets recover.`;
  }
  if (lower.includes("bank")) return "Banks remain in a constructive setup. HDFCBANK & ICICIBANK lead on AI conviction. Watch NIM compression risk if RBI eases.";
  if (lower.includes("nifty")) return "NIFTY 50 at 24,862. Breadth positive, FII flows turning. Key support 24,600; resistance 25,100. Bias: mildly bullish.";
  return "I can analyze any NSE/BSE stock, compare valuations, summarize sector themes, or interpret macro events. Try mentioning a ticker symbol.";
}

function AIChatPage() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "ai", text: "Hi — I'm Dalal AI. Ask me about any Indian stock, sector, or macro event." },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setTimeout(() => setMsgs((m) => [...m, { role: "ai", text: answer(q) }]), 400);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col p-6">
      <header className="mb-4">
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><MessageSquare className="size-7 text-primary" /> AI Chat</h1>
        <p className="text-sm text-muted-foreground">Conversational market research assistant.</p>
      </header>

      <Card className="glass-panel flex flex-1 flex-col overflow-hidden p-4">
        <div className="flex-1 space-y-3 overflow-y-auto pr-2">
          {msgs.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "ai" && <div className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent"><Sparkles className="size-3.5 text-primary-foreground" /></div>}
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/60"}`}>{m.text}</div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs hover:border-primary/40">{s}</button>
          ))}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="mt-3 flex gap-2">
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a stock, sector, or theme…" />
          <Button type="submit" className="gap-1"><Send className="size-4" /> Send</Button>
        </form>
      </Card>
    </div>
  );
}
