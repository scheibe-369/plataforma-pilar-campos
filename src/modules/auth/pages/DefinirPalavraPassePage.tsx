import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { backend } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { Campo } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Credito } from '../components/Credito'
import { PainelMarca } from '../components/PainelMarca'

function Regra({ ok, children }: { ok: boolean; children: string }) {
  return (
    <li className={cn('flex items-center gap-2 text-[13px] transition-colors', ok ? 'text-ok' : 'text-muted-foreground')}>
      {ok ? <CheckCircleIcon weight="fill" className="size-4" /> : <CircleIcon className="size-4" />}
      {children}
    </li>
  )
}

/** Destino dos e-mails de convite e de recuperação (PRD T1). */
export function DefinirPalavraPassePage() {
  const navegar = useNavigate()
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aEnviar, setAEnviar] = useState(false)

  const tamanhoOk = senha.length >= 8
  const iguais = senha.length > 0 && senha === repetir

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (!tamanhoOk) return setErro('A palavra-passe tem de ter pelo menos 8 caracteres.')
    if (!iguais) return setErro('As duas palavras-passe não são iguais.')
    setAEnviar(true)
    try {
      await backend.auth.definirPalavraPasse(senha)
      navegar('/projetos', { replace: true })
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setAEnviar(false)
    }
  }

  return (
    <div className="grid min-h-[100dvh] bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <PainelMarca />
      <main className="flex min-h-[100dvh] flex-col items-center px-6 py-10">
        <div className="flex w-full flex-1 flex-col items-center justify-center">
        <motion.form
          onSubmit={guardar}
          noValidate
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="flex w-full max-w-[400px] flex-col gap-5"
        >
          <div>
            <h1 className="font-display text-[28px] font-semibold tracking-tight">Definir palavra-passe</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Escolha a palavra-passe que vai usar para entrar na plataforma.</p>
          </div>
          <Campo rotulo="Palavra-passe" htmlFor="nova">
            <Input id="nova" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} className="h-10" autoFocus />
          </Campo>
          <Campo rotulo="Repetir palavra-passe" htmlFor="repetir">
            <Input id="repetir" type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} className="h-10" />
          </Campo>
          <ul className="flex flex-col gap-1.5">
            <Regra ok={tamanhoOk}>Pelo menos 8 caracteres</Regra>
            <Regra ok={iguais}>As duas são iguais</Regra>
          </ul>
          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
          <Button type="submit" size="lg" loading={aEnviar} className="w-full">
            Guardar
          </Button>
        </motion.form>
        </div>
        <footer className="pt-10">
          <Credito />
        </footer>
      </main>
    </div>
  )
}
