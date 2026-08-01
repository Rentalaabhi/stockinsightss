import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { DASHBOARD_SECTIONS, type SectionKey } from "@/hooks/use-ui-prefs";

export function DashboardCustomizer({
  visible, toggle, reset,
}: {
  visible: Record<SectionKey, boolean>;
  toggle: (k: SectionKey) => void;
  reset: () => void;
}) {
  const hidden = DASHBOARD_SECTIONS.filter((s) => !visible[s.key]).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5 border-border/60 bg-card/40 print:hidden">
          <SlidersHorizontal className="size-3.5" />
          Customize{hidden ? ` (${hidden} hidden)` : ""}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold">Dashboard sections</span>
          <button onClick={reset} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <RotateCcw className="size-3" /> Reset
          </button>
        </div>
        <div className="space-y-1">
          {DASHBOARD_SECTIONS.map((s) => (
            <label key={s.key} className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 hover:bg-card/60">
              <span className="text-sm">{s.label}</span>
              <Switch checked={visible[s.key]} onCheckedChange={() => toggle(s.key)} />
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
