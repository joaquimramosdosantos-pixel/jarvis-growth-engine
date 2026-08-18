// components/PipelineBoard.tsx
import { Lead } from "@/lib/types";

const STAGES: { key: Lead["pipeline_stage"]; label: string }[] = [
  { key: "new", label: "Novo" },
  { key: "qualifying", label: "Qualificando" },
  { key: "qualified", label: "Qualificado" },
  { key: "demo", label: "Demo" },
  { key: "proposal", label: "Proposta" },
  { key: "negotiation", label: "Negociação" },
  { key: "won", label: "Ganho" },
];

export default function PipelineBoard({ leads }: { leads: Lead[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {STAGES.map((stage) => {
        const count = leads.filter((l) => l.pipeline_stage === stage.key).length;
        return (
          <div
            key={stage.key}
            className="rounded-lg border border-border bg-surface p-3 text-center"
          >
            <p className="text-xs text-muted">{stage.label}</p>
            <p className="mt-1 text-xl font-semibold text-white">{count}</p>
          </div>
        );
      })}
    </div>
  );
}
