import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TIPO_ARTIGO, UNIDADES, unidade, useCapitulos } from '@/modules/referencias'
import type { TipoArtigo } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { parseNumero } from '@/shared/lib/format'
import { Campo } from '@/shared/ui/Layout'
import { useCriarArtigo } from '../api'

const SEM_CAPITULO = 'nenhum'

/** Novo artigo (manual). O código é opcional: sem ele, o backend gera `MAN.nnn`. */
export function NovoArtigoDialogo({ aberto, aoMudar }: { aberto: boolean; aoMudar: (v: boolean) => void }) {
  const navegar = useNavigate()
  const { data: caps } = useCapitulos()
  const criar = useCriarArtigo()
  const [codigo, setCodigo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [un, setUn] = useState('un')
  const [tipo, setTipo] = useState<TipoArtigo>('material')
  const [capitulo, setCapitulo] = useState(SEM_CAPITULO)
  const [uCompra, setUCompra] = useState('')
  const [fator, setFator] = useState('')
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aGravar, setAGravar] = useState(false)

  const fatorNum = fator.trim() ? parseNumero(fator) : null
  const erros = {
    descricao: tentou && !descricao.trim() ? 'Indique a descrição.' : null,
    unidade: tentou && !un.trim() ? 'Indique a unidade.' : null,
    fator: fator.trim() && !(fatorNum && fatorNum > 0) ? 'O fator tem de ser um número maior que zero.' : null,
  }

  function limpar() {
    setCodigo('')
    setDescricao('')
    setUn('un')
    setTipo('material')
    setCapitulo(SEM_CAPITULO)
    setUCompra('')
    setFator('')
    setTentou(false)
    setErro(null)
  }

  async function submeter(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    setErro(null)
    if (!descricao.trim() || !un.trim() || erros.fator) return
    setAGravar(true)
    try {
      const a = await criar.mutateAsync({
        codigo: codigo.trim(),
        descricao: descricao.trim(),
        unidade: un.trim(),
        tipo,
        capitulo_id: capitulo === SEM_CAPITULO ? null : capitulo,
        unidade_compra: uCompra.trim() || null,
        fator_compra: fatorNum,
      })
      toast.success(`Artigo ${a.codigo} criado`, { description: 'Adicione o primeiro preço no detalhe do artigo.' })
      aoMudar(false)
      limpar()
      navegar(`/precos/${a.id}`)
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setAGravar(false)
    }
  }

  const capitulosArtigo = (caps ?? []).filter((c) => c.grupo !== 'unidade_obra')

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        if (!aGravar) aoMudar(v)
        if (!v) limpar()
      }}
    >
      <DialogContent className="sm:max-w-[560px]">
        <form onSubmit={submeter} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Novo artigo</DialogTitle>
            <DialogDescription>Artigo criado à mão. Os preços adicionam-se depois, no detalhe.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Código" htmlFor="na-codigo" ajuda="Opcional. Sem código, é gerado automaticamente.">
              <Input id="na-codigo" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="MAN.001" />
            </Campo>
            <Campo rotulo="Tipo" htmlFor="na-tipo" obrigatorio>
              <Select value={tipo} onValueChange={(v) => setTipo(v as TipoArtigo)}>
                <SelectTrigger id="na-tipo" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TIPO_ARTIGO) as TipoArtigo[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {TIPO_ARTIGO[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
            <Campo rotulo="Descrição" htmlFor="na-desc" obrigatorio erro={erros.descricao} className="col-span-2">
              <Input id="na-desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} aria-invalid={!!erros.descricao || undefined} autoFocus />
            </Campo>
            <Campo rotulo="Unidade" htmlFor="na-un" obrigatorio erro={erros.unidade}>
              <Input id="na-un" list="na-unidades" value={un} onChange={(e) => setUn(e.target.value)} />
              <datalist id="na-unidades">
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>
                    {unidade(u)}
                  </option>
                ))}
              </datalist>
            </Campo>
            <Campo rotulo="Capítulo" htmlFor="na-cap">
              <Select value={capitulo} onValueChange={setCapitulo}>
                <SelectTrigger id="na-cap" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEM_CAPITULO}>Sem capítulo</SelectItem>
                  {capitulosArtigo.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
            <Campo rotulo="Unidade de compra" htmlFor="na-uc" ajuda='Ex.: "saco 50 kg".'>
              <Input id="na-uc" value={uCompra} onChange={(e) => setUCompra(e.target.value)} />
            </Campo>
            <Campo rotulo="Fator de compra" htmlFor="na-fator" erro={erros.fator} ajuda="Unidades base por unidade de compra.">
              <Input id="na-fator" inputMode="decimal" value={fator} onChange={(e) => setFator(e.target.value)} className="tabular" />
            </Campo>
          </div>
          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => aoMudar(false)} disabled={aGravar}>
              Cancelar
            </Button>
            <Button type="submit" loading={aGravar}>
              Criar artigo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
