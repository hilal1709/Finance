import { Card } from "@/components/ui/card";

type MetricProps = {
  label: string;
  value: number;
  note: string;
  tone: "success" | "neutral" | "warning" | "danger";
  part: number;
  total: number;
  unit?: "%";
};

// A 10 × 10 meter repeats the ratio in the copy. The number is never animated.
export function Metric({ label, value, note, tone, part, total, unit }: MetricProps) {
  const percent = total > 0 ? Math.min(100, Math.max(0, Math.round(part / total * 100))) : 0;
  const top = 100 - Math.floor(percent / 10) * 10;
  const edge = (percent % 10) * 10;
  return (
    <Card as="article" className="metric-card" data-tone={tone}>
      <div className="metric-top">{label}</div>
      <div className="metric-reading">
        <div className="metric-value">{value}{unit && <span>{unit}</span>}</div>
        {total > 0 && (
          <span aria-hidden="true" className="dot-meter" data-percent={percent}>
            <span style={{ clipPath: `polygon(0 100%, 0 ${top - 10}%, ${edge}% ${top - 10}%, ${edge}% ${top}%, 100% ${top}%, 100% 100%)` }} />
          </span>
        )}
      </div>
      <div className="metric-note">{note}</div>
    </Card>
  );
}
