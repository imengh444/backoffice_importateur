import type { ReactNode } from 'react'

export function FieldValue({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="field-value">
      <span>{label}</span>
      <strong>{icon}{value}</strong>
    </div>
  )
}
