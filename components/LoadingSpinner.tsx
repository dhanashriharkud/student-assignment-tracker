import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
      <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
      <span>{label}…</span>
    </div>
  );
}
