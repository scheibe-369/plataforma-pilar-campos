import { AtividadeRecente, DadosProjeto, Pendencias, TotaisResumo } from '../components/PainelResumo'
import { PassosProjeto } from '../components/PassosProjeto'
import { useProjetoAtual } from '../hooks/useProjetoAtual'

/** T4 · Resumo: em que ponto está o projeto e o que fazer a seguir. */
export function ResumoPage() {
  const projeto = useProjetoAtual()
  return (
    <div className="flex flex-col gap-6">
      <PassosProjeto projeto={projeto} />
      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-6 max-xl:grid-cols-1">
        <div className="flex flex-col gap-6">
          <Pendencias projeto={projeto} />
          <AtividadeRecente projeto={projeto} />
        </div>
        <div className="flex flex-col gap-6">
          <TotaisResumo projeto={projeto} />
          <DadosProjeto projeto={projeto} />
        </div>
      </div>
    </div>
  )
}
