import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MSG } from "@/lib/ui-messages";

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-4" role="status" aria-label={MSG.loading}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
      <span className="sr-only">{MSG.loading}</span>
    </div>
  );
}

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-3 py-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label={MSG.loading}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-32 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/30 bg-card p-8 text-center">
      <AlertTriangle className="mx-auto size-8 text-destructive" />
      <p className="mt-2 font-semibold">{message ?? MSG.loadFailed}</p>
      {onRetry && (
        <Button size="sm" variant="outline" className="mt-3" onClick={onRetry}>
          {MSG.tryAgain}
        </Button>
      )}
    </div>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden />;
}
