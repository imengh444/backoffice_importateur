import type { ReactNode } from 'react'
import { Typography } from '@mui/material'

export function PageHeading({ kicker, title, subtitle, icon, trailing }: { kicker: string; title: string; subtitle: string; icon: ReactNode; trailing?: ReactNode }) {
  return <div className="page-heading simple-heading"><div className="heading-symbol">{icon}</div><div className="simple-heading-copy"><div className="eyebrow">{kicker}</div><Typography variant="h1">{title}</Typography><p>{subtitle}</p></div>{trailing && <div className="heading-trailing">{trailing}</div>}</div>
}
