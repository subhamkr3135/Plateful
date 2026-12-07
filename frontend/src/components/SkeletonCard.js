export default function SkeletonCard() {
  return (
    <div className="card overflow-hidden animate-pulse">
      <div className="h-48 bg-surface-200/70" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-surface-200/80 rounded-lg w-3/4" />
        <div className="h-3.5 bg-surface-200/60 rounded-md w-1/2" />
        <div className="h-3 bg-surface-200/50 rounded-md w-full" />
        <div className="flex items-baseline gap-2 pt-2">
          <div className="h-7 bg-surface-200/80 rounded-lg w-20" />
          <div className="h-4 bg-surface-200/50 rounded-md w-14" />
        </div>
        <div className="flex gap-2 pt-1">
          <div className="h-6 bg-surface-100 rounded-md w-16" />
          <div className="h-6 bg-surface-100 rounded-md w-20" />
        </div>
        <div className="h-10 bg-surface-200/80 rounded-xl w-full mt-4" />
      </div>
    </div>
  );
}
