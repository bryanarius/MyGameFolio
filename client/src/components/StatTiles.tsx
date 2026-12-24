import './StatTiles.css'

interface StatTilesProps {
  stats: { label: string; value: string | number }[]
}

export function StatTiles({ stats }: StatTilesProps) {
  return (
    <dl className="stats">
      {stats.map((stat) => (
        <div className="stat" key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}
