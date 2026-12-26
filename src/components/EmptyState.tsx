import type { ReactNode } from 'react'
import { SearchRounded } from '@mui/icons-material'

export function EmptyState({ title, text, icon = <SearchRounded /> }: { title?: string; text: string; icon?: ReactNode }) {
  return <div className="empty-state">{icon}{title && <strong>{title}</strong>}<p>{text}</p></div>
}
