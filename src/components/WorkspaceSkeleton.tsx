import { MagneticButton } from './motion/MagneticButton.js';

interface WorkspaceSkeletonProps {
  exiting?: boolean;
}

export function WorkspaceSkeleton({ exiting = false }: WorkspaceSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={[
        'mx-auto w-full space-y-4 px-5 py-5 sm:px-8 lg:px-12',
        exiting ? 'animate-handoff-out pointer-events-none' : 'animate-fade-up',
      ].join(' ')}
    >
      <span className="sr-only">Analyzing client request and verifying verbatim quotes…</span>

      <div className="paper-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="skeleton-shimmer h-6 w-64 rounded-lg" />
            <div className="skeleton-shimmer h-3.5 w-96 max-w-full rounded-md" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MagneticButton
              type="button"
              size="sm"
              loading
              loadingStages={['Analyzing request…', 'Verifying quotes…']}
            >
              Review
            </MagneticButton>
          </div>
        </div>
        <div className="skeleton-shimmer mt-4 h-2.5 w-full rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="paper-panel rounded-2xl p-4 lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="skeleton-shimmer h-4 w-28 rounded-md" />
            <div className="skeleton-shimmer h-6 w-16 rounded-full" />
          </div>
          <div className="space-y-2.5 pt-2">
            <div className="skeleton-shimmer h-3.5 w-full rounded-md" />
            <div className="skeleton-shimmer h-3.5 w-11/12 rounded-md" />
            <div className="skeleton-shimmer h-3.5 w-4/5 rounded-md" />
            <div className="skeleton-shimmer h-3.5 w-full rounded-md" />
            <div className="skeleton-shimmer h-3.5 w-3/4 rounded-md" />
            <div className="skeleton-shimmer h-3.5 w-5/6 rounded-md" />
          </div>
        </div>

        <div className="paper-panel rounded-2xl p-4 lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="skeleton-shimmer h-8 w-72 max-w-full rounded-xl" />
            <div className="skeleton-shimmer h-8 w-9 rounded-lg" />
          </div>
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#d4e0da] bg-[#f5f7f5] p-3.5 dark:border-[#23302b] dark:bg-[#0d1411] space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="skeleton-shimmer h-5 w-24 rounded-full" />
                <div className="skeleton-shimmer h-4 w-20 rounded-md" />
              </div>
              <div className="skeleton-shimmer h-4 w-full rounded-md" />
              <div className="skeleton-shimmer h-3.5 w-2/3 rounded-md" />
            </div>
          ))}
        </div>

        <div className="paper-panel rounded-2xl p-4 lg:col-span-4 space-y-3">
          <div className="skeleton-shimmer h-8 w-full rounded-xl" />
          <div className="space-y-2.5 pt-2">
            <div className="skeleton-shimmer h-5 w-44 rounded-md" />
            <div className="skeleton-shimmer h-16 w-full rounded-xl" />
            <div className="skeleton-shimmer h-4 w-32 rounded-md" />
            <div className="skeleton-shimmer h-10 w-full rounded-lg" />
            <div className="skeleton-shimmer h-10 w-full rounded-lg" />
            <div className="skeleton-shimmer h-10 w-5/6 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
