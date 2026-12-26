import { InsertChartOutlinedRounded } from '@mui/icons-material'

export function EmptyChart({ text }: { text: string }) {
  return <div className="empty-chart"><InsertChartOutlinedRounded /><span>{text}</span></div>
}
