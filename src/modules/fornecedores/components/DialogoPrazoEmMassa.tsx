import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { mensagemDeErro } from '@/shared/lib/erros'
import { parseNumero } from '@/shared/lib/format'
import { Campo } from '@/shared/ui/Layout'
import { validarPrazo } from '../utils'

/** Define o mesmo prazo de entrega para vários fornecedores selecionados (ação em massa, PRD T13). */
export function DialogoPrazoEmMassa({
  aberto,
  aoMudar,
  quantidade,
  aoAplicar,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  quantidade: number
  aoAplicar: (prazo: number | null) => Promise<void>
}) {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aAplicar, setAAplicar] = useState(false)

  useEffect(() => {
    if (aberto) {
      setTexto('')
      setErro(null)
    }
  }, [aberto])

  async function aplicar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    let prazo: number | null
    try {
      const n = texto.trim() === '' ? null : parseNumero(texto)
      if (texto.trim() !== '' && n === null) throw new Error('Indique um número de dias.')
      prazo = validarPrazo(n)
    } catch (err) {
      setErro(mensagemDeErro(err))
      return
    }
    setAAplicar(true)
    try {
      await aoAplicar(prazo)
      aoMudar(false)
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setAAplicar(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !aAplicar && aoMudar(v)}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={aplicar} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Definir prazo de entrega</DialogTitle>
            <DialogDescription>
              {quantidade === 1 ? 'O fornecedor selecionado fica' : `Os ${quantidade} fornecedores selecionados ficam`} com o mesmo prazo. Deixe vazio para remover o prazo.
            </DialogDescription>
          </DialogHeader>
          <Campo rotulo="Prazo de entrega (dias)" htmlFor="prazo-massa" erro={erro} ajuda="Usado para calcular as datas limite das compras.">
            <div className="relative">
              <Input id="prazo-massa" inputMode="numeric" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus className="pr-14 tabular" placeholder="Ex.: 7" />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">dias</span>
            </div>
          </Campo>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => aoMudar(false)} disabled={aAplicar}>
              Cancelar
            </Button>
            <Button type="submit" loading={aAplicar}>
              Aplicar a {quantidade === 1 ? '1 fornecedor' : `${quantidade} fornecedores`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
