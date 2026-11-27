import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { unidade, useFornecedores } from '@/modules/referencias'
import type { Uuid } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatKz, hojeLuanda, parseNumero } from '@/shared/lib/format'
import { CampoData } from '@/shared/ui/CampoData'
import { Campo } from '@/shared/ui/Layout'
import { Seletor } from '@/shared/ui/Seletor'
import { useAdicionarPreco } from '../api'

/**
 * Preço manual (fonte "Manual"). Insere em `precos`; um preço nunca se edita nem se apaga,
 * por isso um valor errado corrige-se com um preço novo.
 */
export function AdicionarPrecoDialogo({
  aberto,
  aoMudar,
  artigoId,
  unidadeArtigo,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  artigoId: Uuid
  unidadeArtigo: string
}) {
  const adicionar = useAdicionarPreco()
  const { data: fornecedores } = useFornecedores()
  const [valor, setValor] = useState('')
  const [fornecedor, setFornecedor] = useState<string | null>(null)
  const [data, setData] = useState<string | null>(hojeLuanda())
  const [referencia, setReferencia] = useState('')
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const valorNum = parseNumero(valor)
  const erros = {
    valor: tentou && !(valorNum && valorNum > 0) ? 'Indique um valor maior que zero.' : null,
    data: tentou && !data ? 'Indique a data do preço.' : null,
  }

  function limpar() {
    setValor('')
    setFornecedor(null)
    setData(hojeLuanda())
    setReferencia('')
    setTentou(false)
    setErro(null)
  }

  async function submeter(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    setErro(null)
    if (!(valorNum && valorNum > 0) || !data) return
    try {
      await adicionar.mutateAsync({ artigo_id: artigoId, valor: valorNum, fornecedor_id: fornecedor, data_preco: data, referencia: referencia.trim() || null })
      toast.success('Preço adicionado', { description: `${formatKz(valorNum)} por ${unidade(unidadeArtigo)}` })
      aoMudar(false)
      limpar()
    } catch (err) {
      setErro(mensagemDeErro(err))
    }
  }

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        if (!adicionar.isPending) aoMudar(v)
        if (!v) limpar()
      }}
    >
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={submeter} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Adicionar preço manual</DialogTitle>
            <DialogDescription>Os preços não se editam nem se apagam. Um valor errado corrige-se com um preço novo.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo={`Valor por ${unidade(unidadeArtigo)} (Kz)`} htmlFor="ap-valor" obrigatorio erro={erros.valor}>
              <Input
                id="ap-valor"
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="0,00"
                className="text-right tabular"
                aria-invalid={!!erros.valor || undefined}
                autoFocus
              />
            </Campo>
            <Campo rotulo="Data do preço" htmlFor="ap-data" obrigatorio erro={erros.data}>
              <CampoData id="ap-data" valor={data} aoMudar={setData} invalido={!!erros.data} />
            </Campo>
            <Campo rotulo="Fornecedor" ajuda="Opcional." className="col-span-2">
              <Seletor
                rotulo="Fornecedor"
                itens={(fornecedores ?? []).map((f) => ({ valor: f.id, rotulo: f.nome, detalhe: f.telefone ?? undefined }))}
                valor={fornecedor}
                aoMudar={(v) => setFornecedor(v === fornecedor ? null : v)}
                placeholder="Sem fornecedor"
                placeholderPesquisa="Pesquisar fornecedor"
                largura={420}
              />
            </Campo>
            <Campo rotulo="Referência" htmlFor="ap-ref" ajuda="Ex.: número da proforma ou da fatura." className="col-span-2">
              <Input id="ap-ref" value={referencia} onChange={(e) => setReferencia(e.target.value)} />
            </Campo>
          </div>
          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => aoMudar(false)} disabled={adicionar.isPending}>
              Cancelar
            </Button>
            <Button type="submit" loading={adicionar.isPending}>
              Adicionar preço
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
