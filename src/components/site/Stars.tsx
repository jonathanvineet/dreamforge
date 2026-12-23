import { Star } from "lucide-react";

export function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-1 text-ember" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} strokeWidth={1.6} fill={n <= value ? "currentColor" : "none"} aria-hidden="true" />)}
    </span>
  );
}
