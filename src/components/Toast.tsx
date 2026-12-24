import { Icon } from '../assets/icons/Icon'

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      className="fixed bottom-24 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-950 px-4 py-3 text-sm font-medium text-white shadow-2xl lg:bottom-6 lg:right-6"
      style={{ animation: 'toast-in .22s ease-out' }}
      role="status"
    >
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-500 text-emerald-950">
        <Icon name="check" size={14} />
      </span>
      <p className="flex-1 text-xs leading-5 text-emerald-50">{message}</p>
      <button className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white" aria-label="Dismiss notification" onClick={onClose}>
        <Icon name="close" size={15} />
      </button>
    </div>
  )
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-label="Loading content">
      {Array.from({ length: rows }, (_, index) => (
        <div
          className="h-20 rounded-2xl bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 bg-[length:200%_100%]"
          style={{ animation: 'skeleton 1.4s ease-in-out infinite' }}
          key={index}
        />
      ))}
    </div>
  )
}
