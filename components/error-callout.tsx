import { AlertCircle } from "lucide-react";

export function ErrorCallout({ error }: { error: string | undefined }) {
  if (!error) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
      <AlertCircle className="h-4 w-4 mt-0.5 text-destructive" />
      <div>
        <div className="font-medium text-destructive">Request failed</div>
        <div className="text-xs text-muted-foreground mt-0.5 break-all">{error}</div>
      </div>
    </div>
  );
}
