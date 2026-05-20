import { type LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
      {Icon ? <Icon className="h-8 w-8 text-muted-foreground" /> : null}
      <div>
        <div className="text-sm font-medium">{title}</div>
        {description ? <div className="mt-1 text-xs text-muted-foreground max-w-md">{description}</div> : null}
      </div>
      {action}
    </div>
  );
}
