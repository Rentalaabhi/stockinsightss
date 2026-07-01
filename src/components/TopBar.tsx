import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Brain, LogOut, Mic, MicOff, Search, User } from "lucide-react";
import { toast } from "sonner";
import { NSE_DIRECTORY_UNIQUE } from "@/lib/nse-directory";
import { useSymbols, stripExch } from "@/lib/live-data";
import { supabase } from "@/integrations/supabase/client";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Minimal type for Web Speech API
type SpeechRecognitionLike = {
  start: () => void; stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  continuous: boolean; interimResults: boolean; lang: string;
};

export function TopBar() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  // Voice search: parse phrases like "show TCS", "open Reliance", "go to dashboard"
  const startVoice = () => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) { toast.error("Voice not supported in this browser"); return; }
    const rec = new Ctor();
    rec.lang = "en-IN"; rec.interimResults = false; rec.continuous = false;
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript.toLowerCase().trim();
      handleVoice(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = (e) => { setListening(false); toast.error("Voice error: " + (e.error || "unknown")); };
    recogRef.current = rec;
    setListening(true);
    rec.start();
    toast("Listening… try: \"show TCS fundamentals\"", { duration: 3000 });
  };

  const handleVoice = (text: string) => {
    toast.success(`Heard: "${text}"`);
    const navMap: Record<string, string> = {
      dashboard: "/dashboard", markets: "/markets", portfolio: "/portfolio",
      watchlist: "/watchlists", watchlists: "/watchlists", screener: "/screeners",
      screeners: "/screeners", news: "/news", alerts: "/alerts", compare: "/compare",
      earnings: "/earnings", options: "/options", flows: "/flows", chat: "/ai-chat",
      settings: "/settings", "ai chat": "/ai-chat", "smart money": "/flows",
    };
    for (const [k, v] of Object.entries(navMap)) {
      if (text.includes(k)) { navigate({ to: v }); return; }
    }
    // Try to resolve a stock symbol/name
    const tokens = text.replace(/show|open|go to|me|the|stock|fundamentals|chart|details|please/g, "").trim();
    const match = NSE_DIRECTORY_UNIQUE.find((s) =>
      s.symbol.toLowerCase() === tokens || s.name.toLowerCase().includes(tokens) || tokens.includes(s.symbol.toLowerCase()),
    );
    if (match) { navigate({ to: "/stock/$symbol", params: { symbol: match.symbol } }); return; }
    toast.error("Sorry, couldn't match that — try a ticker or page name.");
  };

  const liveSymbols = useSymbols(); // full NSE master, loaded once

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];

    // Merge the curated directory with the full live NSE master (dedup by symbol).
    const seen = new Set<string>();
    type Row = { symbol: string; name: string };
    const pool: Row[] = [];
    for (const s of liveSymbols) {
      if (seen.has(s.symbol)) continue;
      seen.add(s.symbol);
      pool.push({ symbol: s.symbol, name: s.name });
    }
    for (const s of NSE_DIRECTORY_UNIQUE) {
      if (seen.has(s.symbol)) continue;
      seen.add(s.symbol);
      pool.push({ symbol: s.symbol, name: s.name });
    }

    const matched = pool.filter(
      (s) => s.symbol.toLowerCase().includes(t) || s.name.toLowerCase().includes(t),
    );
    matched.sort((a, b) => {
      const score = (e: Row) => {
        const sym = e.symbol.toLowerCase();
        const name = e.name.toLowerCase();
        if (sym === t) return 0;
        if (sym.startsWith(t)) return 1;
        if (name.startsWith(t)) return 2;
        if (sym.includes(t)) return 3;
        return 4;
      };
      return score(a) - score(b);
    });
    return matched.slice(0, 12).map((d) => ({
      symbol: stripExch(d.symbol),
      name: d.name,
    }));
  }, [q, liveSymbols]);


  const crumb = pathname.replace("/", "").split("/")[0] || "Dashboard";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl">
      <SidebarTrigger className="text-muted-foreground" />
      <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
        <span className="text-foreground/60">Terminal</span>
        <span>/</span>
        <span className="capitalize text-foreground">{crumb.replace("-", " ")}</span>
      </div>

      <div className="relative ml-auto w-full max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search NSE/BSE stocks, indices, sectors…"
          className="pl-9 pr-20 h-10 bg-card/60 border-border/60 focus-visible:ring-primary/50"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 select-none items-center gap-1 rounded border border-border/60 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground md:inline-flex">
          ⌘ K
        </kbd>
        {open && results.length > 0 && (
          <div className="absolute top-12 left-0 right-0 glass-strong rounded-xl border border-border/60 overflow-hidden shadow-2xl">
            {results.map((s) => (
              <button
                key={s.symbol}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { navigate({ to: "/stock/$symbol", params: { symbol: s.symbol } }); setQ(""); setOpen(false); }}
                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-primary/10 text-left"
              >
                <div>
                  <div className="font-mono text-sm font-semibold">{s.symbol}</div>
                  <div className="text-xs text-muted-foreground">{s.name}</div>
                </div>
                <div className="text-right">
                  {s.price !== undefined ? (
                    <>
                      <div className="font-mono text-sm">₹{s.price.toFixed(2)}</div>
                      <div className={`text-xs font-mono ${(s.changePct ?? 0) >= 0 ? "text-bull" : "text-bear"}`}>
                        {(s.changePct ?? 0) >= 0 ? "+" : ""}{(s.changePct ?? 0).toFixed(2)}%
                      </div>
                    </>
                  ) : (
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Open</div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Button
        variant="ghost" size="icon"
        onClick={() => listening ? recogRef.current?.stop() : startVoice()}
        className={`text-muted-foreground hover:text-foreground ${listening ? "text-bear animate-pulse" : ""}`}
        title="Voice search (Web Speech API)"
      >
        {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
      </Button>
      <Button asChild variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" title="Nova AI chat">
        <Link to="/ai-chat"><Brain className="size-5" /></Link>
      </Button>
      <Button asChild variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground" title="Alerts">
        <Link to="/alerts">
          <Bell className="size-5" />
          <span className="absolute top-2 right-2 size-1.5 rounded-full bg-accent animate-pulse-dot" />
        </Link>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full">
            <div className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold text-sm">
              {(email?.[0] || "U").toUpperCase()}
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 glass-strong">
          <DropdownMenuLabel className="font-normal">
            <div className="text-xs text-muted-foreground">Signed in as</div>
            <div className="truncate font-medium">{email ?? "Guest"}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/settings"><User className="mr-2 size-4" />Profile</Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/auth" }); }}>
            <LogOut className="mr-2 size-4" />Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
