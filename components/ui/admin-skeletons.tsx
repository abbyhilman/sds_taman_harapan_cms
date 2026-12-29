'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function CardGridSkeleton({
  cards = 6,
  columns = 'sm:grid-cols-2 lg:grid-cols-3',
  withImage = true,
  className,
}: {
  cards?: number;
  columns?: string;
  withImage?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('min-h-screen bg-[#f8fbff] p-4 sm:p-6 lg:p-8', className)}>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-36 rounded-md" />
        </div>

        <div className={cn('grid gap-4', columns)}>
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl bg-white shadow-md">
              {withImage && <Skeleton className="h-40 w-full rounded-none" />}
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-8 flex-1 rounded-md" />
                  <Skeleton className="h-8 w-9 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GalleryGridSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div className="min-h-screen bg-[#f8fbff] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-4 w-60" />
          </div>
          <Skeleton className="h-10 w-36 rounded-md" />
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl bg-white shadow-md">
              <Skeleton className="h-48 w-full rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TablePageSkeleton({
  rows = 6,
  stats = 3,
}: {
  rows?: number;
  stats?: number;
}) {
  return (
    <div className="min-h-screen bg-[#f8fbff] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-10 w-40 rounded-md" />
        </div>

        {stats > 0 && (
          <div className={cn('grid gap-4', stats >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3')}>
            {Array.from({ length: stats }).map((_, i) => (
              <div key={i} className="rounded-xl bg-white p-5 shadow-sm space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-16" />
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-9 w-full sm:w-72" />
            <Skeleton className="h-9 w-36" />
          </div>
          <div className="space-y-3 pt-2">
            {Array.from({ length: rows }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FormPageSkeleton({ sections = 3 }: { sections?: number }) {
  return (
    <div className="min-h-screen bg-[#f8fbff] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>

        {Array.from({ length: sections }).map((_, i) => (
          <div key={i} className="rounded-xl bg-white p-6 shadow-md space-y-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
