import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { CronogramaAtividade, Uuid } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { parseNumero } from '@/shared/lib/format'
import { Campo } from '@/shared/ui/Layout'
import { Seletor } from '@/shared/ui/Seletor'
import { useInserirAtividade } from '../api'

const SEM = '__inicio__'

/** Atividade adicionada à mão: sem horas do orçamento, a duração é introduzida direto (PRD T9). */
export function DialogoNovaAtividade({
  aberto,
  aoMudar,
  projetoId,
  atividades,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  projetoId: Uuid
  atividades: CronogramaAtividade[]
}) {
  const inserir = useInserirAtividade(projetoId)
  const ultima = atividades[atividades.length - 1]
  const [nome, setNome] = useState('')
  const [duracao, setDuracao] = useState('5')
  const [equipa, setEquipa] = useState('2')
  const [depois, setDepois] = useState<string>(ultima?.id ?? SEM)
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const d = parseNumero(duracao)
  const e = parseNumero(equipa)
  const erros = {
    nome: tentou && !nome.trim() ? 'Indique o nome da atividade.' : null,
    duracao: tentou && (d === null || !Number.isInteger(d) || d < 1) ? 'Indique um número inteiro de dias úteis, pelo menos 1.' : null,
    equipa: tentou && (e === null || !Number.isInteger(e) || e < 1) ? 'Indique pelo menos 1 pessoa.' : null,
  }

  function limpar() {
    setNome('')
    setDuracao('5')
    setEquipa('2')
    setDepois(atividades[atividades.length - 1]?.id ?? SEM)
    setTentou(false)
    setErro(null)
  }

  async function submeter(ev: FormEvent) {
    ev.preventDefault()
    setTentou(true)
    setErro(null)
    if (!nome.trim() || erros.duracao || erros.equipa || d === null || e === null) return
    try {
      await inserir.mutateAsync({ nome: nome.trim(), duracao_dias: d, equipa: e, predecessoras: depois === SEM ? [] : [depois] })
      limpar()
      aoMudar(false)
    } catch (err) {
      setErro(mensagemDeErro(err))
    }
  }

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        if (!v) limpar()
        aoMudar(v)
      }}
    >
      <DialogContent>
        <form onSubmit={submeter} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Adicionar atividade</DialogTitle>
            <DialogDescription>Uma atividade fora do orçamento, por exemplo licenças ou secagens. A duração é introduzida à mão.</DialogDescription>
          </DialogHeader>
          <Campo rotulo="Atividade" htmlFor="nova-ativ-nome" obrigatorio erro={erros.nome}>
            <Input id="nova-ativ-nome" value={nome} onChange={(x) => setNome(x.target.value)} placeholder="Ex.: Cura do betão" autoFocus />
          </Campo>
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Duração (dias úteis)" htmlFor="nova-ativ-dur" obrigatorio erro={erros.duracao}>
              <Input id="nova-ativ-dur" inputMode="numeric" value={duracao} onChange={(x) => setDuracao(x.target.value)} className="tabular" />
            </Campo>
            <Campo rotulo="Pessoas na equipa" htmlFor="nova-ativ-eq" erro={erros.equipa}>
              <Input id="nova-ativ-eq" inputMode="numeric" value={equipa} onChange={(x) => setEquipa(x.target.value)} className="tabular" />
            </Campo>
          </div>
          <Campo rotulo="Começa depois de" ajuda="Pode escolher mais precedências depois, na tabela.">
            <Seletor
              rotulo="Começa depois de"
              valor={depois}
              aoMudar={(v) => setDepois(v)}
              largura={420}
              itens={[
                { valor: SEM, rotulo: 'Início da obra' },
                ...atividades.map((a) => ({ valor: a.id, rotulo: `${a.ordem}. ${a.nome}` })),
              ]}
              placeholderPesquisa="Pesquisar atividade"
            />
          </Campo>
          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => aoMudar(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={inserir.isPending}>
              Adicionar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
