import { useState } from 'react'
import { ArrowCounterClockwiseIcon, FlaskIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { backend } from '@/shared/api'
import { Confirmacao } from '@/shared/ui/Confirmacao'

/** Só no modo de demonstração: repor os dados de origem. */
export function SeccaoDemonstracao() {
  const [aberto, setAberto] = useState(false)
  if (!backend.reporDemonstracao) return null
  return (
    <section id="demonstracao" className="flex scroll-mt-6 flex-wrap items-center gap-4 rounded-xl border border-dashed border-bronze-100 bg-bronze-50/60 px-5 py-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-bronze-100 text-bronze-700">
        <FlaskIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[15px] font-semibold text-foreground">Dados de demonstração</h2>
        <p className="text-[13px] text-muted-foreground">A plataforma está a usar dados fictícios guardados neste navegador. Pode voltar ao estado inicial a qualquer momento.</p>
      </div>
      <Button variant="outline" size="sm" onClick={() => setAberto(true)}>
        <ArrowCounterClockwiseIcon />
        Repor dados de origem
      </Button>
      <Confirmacao
        aberto={aberto}
        aoMudar={setAberto}
        titulo="Repor os dados de demonstração?"
        descricao="Todos os projetos, ficheiros e alterações feitos nesta demonstração são apagados e voltam os dados de origem. Não é possível desfazer."
        rotuloConfirmar="Repor dados"
        perigo
        aoConfirmar={async () => {
          await backend.reporDemonstracao!()
          location.reload()
        }}
      />
    </section>
  )
}
