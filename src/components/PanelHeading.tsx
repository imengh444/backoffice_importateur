import type { ReactNode } from 'react'

export function PanelHeading({ title, caption, trailing }: { title: string; caption?: string; trailing?: ReactNode }) {
  return <div className="panel-heading"><div><h2>{title}</h2>{caption && <p>{caption}</p>}</div>{trailing && <div className="panel-trailing">{trailing}</div>}</div>
}
