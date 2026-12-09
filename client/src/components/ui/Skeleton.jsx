import { cn } from '@/lib/utils';

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-md bg-[#EDF0F1]', className)} />;
}

export function CardSkeleton({ lines = 3 }) {
  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between mb-5">
        <div>
          <Skeleton className="h-4 w-32 mb-2" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-8 w-40 mb-4" />
      <div className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
      </div>
    </div>
  );
}
