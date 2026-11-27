import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartLineIcon } from '@phosphor-icons/react'
import { FONTE_PRECO } from '@/modules/referencias'
import type { Preco } from '@/shared/api'
import { formatData, formatKz, formatKzCompacto } from '@/shared/lib/format'

interface Ponto {
  data: string
  valor: number
  fonte: string
  confirmado: boolean
}

function Dica({ active, payload }: { active?: boolean; payload?: { payload: Ponto }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-pop">
      <p className="font-medium text-foreground tabular">{formatKz(p.valor)}</p>
      <p className="mt-0.5 text-muted-foreground">
        {formatData(p.data)}, {p.fonte}
      </p>
      {!p.confirmado && <p className="mt-0.5 font-medium text-warn">Por confirmar</p>}
    </div>
  )
}

/** Evolução simples do preço (só leitura). Pontos por confirmar aparecem vazados. */
export function GraficoPrecos({ precos }: { precos: Preco[] }) {
  const pontos: Ponto[] = [...precos]
    .sort((a, b) => (a.data_preco < b.data_preco ? -1 : a.data_preco > b.data_preco ? 1 : a.criado_em.localeCompare(b.criado_em)))
    .map((p) => ({ data: p.data_preco, valor: p.valor, fonte: FONTE_PRECO[p.fonte], confirmado: p.confirmado }))

  if (pontos.length < 2) {
    return (
      <div className="flex h-[180px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-center text-[13px] text-muted-foreground">
        <ChartLineIcon className="size-5" />O gráfico aparece quando houver dois ou mais preços.
      </div>
    )
  }

  return (
    <div className="h-[220px] w-full" role="img" aria-label="Evolução do preço do artigo">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={pontos} margin={{ top: 10, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis
            dataKey="data"
            tickFormatter={(d: string) => formatData(d).slice(0, 5) + '/' + d.slice(2, 4)}
            tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            minTickGap={24}
          />
          <YAxis
            width={74}
            tickFormatter={(v: number) => formatKzCompacto(v)}
            tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<Dica />} cursor={{ stroke: 'var(--sage-200)', strokeWidth: 1.5 }} />
          <Line
            type="monotone"
            dataKey="valor"
            stroke="var(--sage-500)"
            strokeWidth={2.25}
            dot={(props: { cx?: number; cy?: number; payload?: Ponto; index?: number }) => (
              <circle
                key={props.index}
                cx={props.cx}
                cy={props.cy}
                r={4}
                stroke="var(--sage-700)"
                strokeWidth={1.75}
                fill={props.payload?.confirmado ? 'var(--sage-700)' : 'var(--card)'}
              />
            )}
            activeDot={{ r: 6, fill: 'var(--bronze-500)', stroke: 'var(--card)', strokeWidth: 2 }}
            animationDuration={700}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
