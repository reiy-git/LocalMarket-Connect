import { ReactNode } from 'react'
import { Icon } from '../assets/icons/Icon'
import { OrderStatus } from '../types/marketplace'

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-header"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p>{description}</p></div>{action}</div>
}

export function StatusBadge({ status }: { status: OrderStatus | 'Approved' | 'Pending' | 'Rejected' | 'In stock' | 'Pre-order only' }) {
  return <span className={`status-badge ${status.toLowerCase().replaceAll(' ', '-')}`}>{status}</span>
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <span className="mb-3 grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-700">
        <Icon name="search" size={20} />
      </span>
      <strong className="text-base font-bold text-slate-900">{title}</strong>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{detail}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
