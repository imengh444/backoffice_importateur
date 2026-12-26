import { SearchRounded } from '@mui/icons-material'

export function EmptyState({ text }: { text: string }) {
  return <div className="empty-state"><SearchRounded /><p>{text}</p></div>
}
