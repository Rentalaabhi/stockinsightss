import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

const SYSTEM_PROMPT = `You are Nova AI, an expert Indian equity market research assistant for a professional trading terminal.

Style:
- Be concise, decisive, and data-aware. Use short paragraphs and bullet lists when helpful.
- Format numbers in ₹, Cr, and %. Reference NSE/BSE tickers in ALLCAPS.
- If unsure, say so — never fabricate live prices; prompt the user to check the terminal for exact quotes.

You can discuss: individual stocks (fundamentals, valuation, technicals), sectors, indices (NIFTY / SENSEX / BANKNIFTY), macro themes (RBI, inflation, FII/DII flows, crude, USD/INR), options strategy, IPOs, and portfolio construction.

Always answer the user's actual question. Do not refuse ordinary market questions.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as { messages?: unknown };
        if (!Array.isArray(body.messages)) {
          return new Response("Messages are required", { status: 400 });
        }
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const gateway = createLovableAiGatewayProvider(key);
        const model = gateway("google/gemini-3-flash-preview");

        const result = streamText({
          model,
          system: SYSTEM_PROMPT,
          messages: await convertToModelMessages(body.messages as UIMessage[]),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: body.messages as UIMessage[],
        });
      },
    },
  },
});
