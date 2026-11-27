import { useState, type ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { mensagemDeErro } from '@/shared/lib/erros'

/**
 * Confirmação para ações que não se desfazem (PRD 2.12).
 * Mantém o diálogo aberto enquanto a ação corre e mostra o erro dentro dele.
 */
export function Confirmacao({
  aberto,
  aoMudar,
  titulo,
  descricao,
  rotuloConfirmar,
  perigo = false,
  aoConfirmar,
  children,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  titulo: string
  descricao: ReactNode
  rotuloConfirmar: string
  perigo?: boolean
  aoConfirmar: () => Promise<unknown> | unknown
  children?: ReactNode
}) {
  const [a, setA] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function confirmar() {
    setA(true)
    setErro(null)
    try {
      await aoConfirmar()
      aoMudar(false)
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setA(false)
    }
  }

  return (
    <AlertDialog
      open={aberto}
      onOpenChange={(v) => {
        if (!a) {
          aoMudar(v)
          if (!v) setErro(null)
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-sm leading-relaxed text-muted-foreground">{descricao}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {erro && (
          <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
            {erro}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={a}>Cancelar</AlertDialogCancel>
          <Button variant={perigo ? 'destructive' : 'default'} loading={a} onClick={confirmar}>
            {rotuloConfirmar}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
