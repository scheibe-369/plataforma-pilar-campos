import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { UNIDADES, unidade } from '@/modules/referencias'
import type { Capitulo, Projeto } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { parseNumero } from '@/shared/lib/format'
import { Campo } from '@/shared/ui/Layout'
import { useInserirLinha } from '../api'

/** Adicionar linha à mão. Entra por confirmar, como manda o contrato. */
export function DialogoNovaLinha({
  aberto,
  aoMudar,
  projeto,
  capitulos,
  capituloInicial,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  projeto: Projeto
  capitulos: Capitulo[]
  capituloInicial: string | null
}) {
  const inserir = useInserirLinha(projeto.id)
  const [capitulo, setCapitulo] = useState('')
  const [codigo, setCodigo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [un, setUn] = useState('m2')
  const [qtd, setQtd] = useState('')
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const campoDescricao = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!aberto) return
    setCapitulo(capituloInicial ?? capitulos[0]?.id ?? '')
    setCodigo('')
    setDescricao('')
    setUn('m2')
    setQtd('')
    setTentou(false)
    setErro(null)
  }, [aberto, capituloInicial, capitulos])

  const qtdNum = qtd.trim() ? parseNumero(qtd) : null
  const erros = {
    descricao: tentou && !descricao.trim() ? 'Indique a descrição.' : null,
    qtd: qtd.trim() && qtdNum === null ? 'Número inválido. Use vírgula para as casas decimais.' : null,
    un: tentou && !un.trim() ? 'Indique a unidade.' : null,
  }

  async function guardar(e: { preventDefault: () => void }, continuar: boolean) {
    e.preventDefault()
    setTentou(true)
    setErro(null)
    if (!descricao.trim() || !un.trim() || erros.qtd || !capitulo) return
    try {
      await inserir.mutateAsync({
        projeto_id: projeto.id,
        capitulo_id: capitulo,
        codigo: codigo.trim() || null,
        descricao: descricao.trim(),
        unidade: un.trim(),
        quantidade: qtdNum,
      })
      toast.success('Linha adicionada', { description: descricao.trim() })
      if (continuar) {
        setCodigo('')
        setDescricao('')
        setQtd('')
        setTentou(false)
        campoDescricao.current?.focus()
      } else aoMudar(false)
    } catch (err) {
      setErro(mensagemDeErro(err))
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent className="sm:max-w-[560px]">
        <form onSubmit={(e) => guardar(e, false)} noValidate className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Adicionar linha</DialogTitle>
            <DialogDescription>A linha entra no mapa por confirmar.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_140px] gap-4">
            <Campo rotulo="Capítulo" obrigatorio className="col-span-2">
              <Select value={capitulo} onValueChange={setCapitulo}>
                <SelectTrigger className="w-full" aria-label="Capítulo">
                  <SelectValue placeholder="Escolher capítulo" />
                </SelectTrigger>
                <SelectContent>
                  {capitulos.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.codigo} · {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
            <Campo rotulo="Descrição" htmlFor="nl-desc" obrigatorio erro={erros.descricao} className="col-span-2">
              <Input ref={campoDescricao} id="nl-desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} autoFocus aria-invalid={!!erros.descricao || undefined} />
            </Campo>
            <Campo rotulo="Código" htmlFor="nl-cod" ajuda="Opcional. Se for o código de uma composição, fica associada.">
              <Input id="nl-cod" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
            </Campo>
            <Campo rotulo="Unidade" htmlFor="nl-un" obrigatorio erro={erros.un}>
              <Input id="nl-un" list="unidades-mapa" value={un} onChange={(e) => setUn(e.target.value)} />
              <datalist id="unidades-mapa">
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>
                    {unidade(u)}
                  </option>
                ))}
              </datalist>
            </Campo>
            <Campo rotulo="Quantidade" htmlFor="nl-qtd" erro={erros.qtd} ajuda="Pode ficar em falta e preencher depois." className="col-span-2 max-w-[220px]">
              <Input id="nl-qtd" inputMode="decimal" value={qtd} onChange={(e) => setQtd(e.target.value)} className="text-right tabular" />
            </Campo>
          </div>
          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => aoMudar(false)}>
              Cancelar
            </Button>
            <Button type="button" variant="outline" disabled={inserir.isPending} onClick={(e) => guardar(e, true)}>
              Guardar e adicionar outra
            </Button>
            <Button type="submit" loading={inserir.isPending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
