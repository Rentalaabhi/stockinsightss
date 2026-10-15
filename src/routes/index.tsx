import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NOVA INSIGHTS \u2014 AI Indian Stock Market Intelligence" },
      { name: "description", content: "Live NSE & BSE prices, AI analysis, scanners, options and smart-money flows in one institutional-grade terminal." },
      { property: "og:title", content: "NOVA INSIGHTS \u2014 AI Indian Stock Market Intelligence" },
      { property: "og:description", content: "Live NSE & BSE prices, AI analysis, scanners, options and smart-money flows in one institutional-grade terminal." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "NOVA INSIGHTS \u2014 AI Indian Stock Market Intelligence" },
      { name: "twitter:description", content: "Live NSE & BSE prices, AI analysis, scanners, options and smart-money flows in one institutional-grade terminal." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/" }],
  }),
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/dashboard" : "/auth" });
  },
  component: () => null,
});
