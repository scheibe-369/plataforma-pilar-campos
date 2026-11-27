import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, EnvelopeSimpleIcon, EyeIcon, EyeSlashIcon, FlaskIcon } from '@phosphor-icons/react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import logoCor from '@/assets/brand/logo-cor.webp'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { backend } from '@/shared/api'
import { mensagemDeErro } from '@/shared/lib/erros'
import { Campo } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Credito } from '../components/Credito'
import { PainelMarca } from '../components/PainelMarca'
import { useSessao } from '../hooks/useSessao'

type Modo = 'entrar' | 'recuperar' | 'enviado'

/** T1 · Entrar. Sem registo aberto: os utilizadores são criados em Definições. */
export function EntrarPage() {
  const { sessao, aCarregar } = useSessao()
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aEnviar, setAEnviar] = useState(false)

  if (!aCarregar && sessao) return <Navigate to={params.get('seguinte') || '/projetos'} replace />

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (!email.trim() || !senha) {
      setErro('Indique o e-mail e a palavra-passe.')
      return
    }
    setAEnviar(true)
    try {
      await backend.auth.entrar(email, senha)
      navegar(params.get('seguinte') || '/projetos', { replace: true })
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setAEnviar(false)
    }
  }

  async function recuperar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setErro('Indique um e-mail válido.')
      return
    }
    setAEnviar(true)
    try {
      await backend.auth.recuperarPalavraPasse(email)
      setModo('enviado')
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
        <div className="w-full max-w-[400px]">
          <img src={logoCor} alt="Pilar Campos" width={558} height={297} className="mb-10 w-[168px] lg:hidden" />
          <AnimatePresence mode="wait" initial={false}>
            {modo === 'entrar' && (
              <motion.form
                key="entrar"
                onSubmit={entrar}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
                className="flex flex-col gap-5"
                noValidate
              >
                <div>
                  <h1 className="font-display text-[28px] font-semibold tracking-tight">Entrar</h1>
                  <p className="mt-1.5 text-sm text-muted-foreground">Use o e-mail e a palavra-passe da sua conta.</p>
                </div>
                <Campo rotulo="E-mail" htmlFor="email">
                  <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" autoFocus />
                </Campo>
                <Campo rotulo="Palavra-passe" htmlFor="senha">
                  <div className="relative">
                    <Input
                      id="senha"
                      type={ver ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setVer((v) => !v)}
                      aria-label={ver ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                      className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      {ver ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
                    </button>
                  </div>
                </Campo>
                <AnimatePresence>
                  {erro && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto', x: [0, -4, 4, -2, 0] }}
                      exit={{ opacity: 0, height: 0 }}
                      className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger"
                    >
                      {erro}
                    </motion.p>
                  )}
                </AnimatePresence>
                <Button type="submit" size="lg" loading={aEnviar} className="w-full">
                  Entrar
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setErro(null)
                    setModo('recuperar')
                  }}
                  className="self-center text-[13px] font-medium text-primary underline-offset-4 hover:underline"
                >
                  Esqueci-me da palavra-passe
                </button>
                {backend.acessoDemonstracao && (
                  <div className="mt-2 flex items-start gap-3 rounded-xl border border-bronze-100 bg-bronze-50 px-4 py-3 text-[13px] text-bronze-700">
                    <FlaskIcon className="mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium">Modo de demonstração, com dados fictícios.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(backend.acessoDemonstracao!.email)
                          setSenha(backend.acessoDemonstracao!.palavraPasse)
                          setErro(null)
                        }}
                        className="mt-1 font-medium underline underline-offset-4 hover:text-foreground"
                      >
                        Preencher o acesso de demonstração
                      </button>
                    </div>
                  </div>
                )}
              </motion.form>
            )}

            {modo === 'recuperar' && (
              <motion.form
                key="recuperar"
                onSubmit={recuperar}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
                className="flex flex-col gap-5"
                noValidate
              >
                <button
                  type="button"
                  onClick={() => {
                    setErro(null)
                    setModo('entrar')
                  }}
                  className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeftIcon className="size-3.5" /> Voltar
                </button>
                <div>
                  <h1 className="font-display text-[28px] font-semibold tracking-tight">Recuperar acesso</h1>
                  <p className="mt-1.5 text-sm text-muted-foreground">Enviamos um e-mail com um link para definir uma nova palavra-passe.</p>
                </div>
                <Campo rotulo="E-mail" htmlFor="email-rec" erro={erro}>
                  <Input id="email-rec" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" autoFocus />
                </Campo>
                <Button type="submit" size="lg" loading={aEnviar} className="w-full">
                  Enviar e-mail de recuperação
                </Button>
              </motion.form>
            )}

            {modo === 'enviado' && (
              <motion.div
                key="enviado"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="flex flex-col items-start gap-4"
              >
                <motion.div
                  initial={{ scale: 0.6, rotate: -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                  className="grid size-12 place-items-center rounded-xl bg-sage-100 text-sage-700"
                >
                  <EnvelopeSimpleIcon className="size-6" />
                </motion.div>
                <h1 className="font-display text-2xl font-semibold tracking-tight">Verifique o seu e-mail</h1>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Se existir uma conta com <span className="font-medium text-foreground">{email}</span>, enviámos um link para definir uma nova palavra-passe.
                </p>
                {backend.demonstracao && (
                  <Button variant="outline" onClick={() => navegar('/definir-palavra-passe')}>
                    Abrir o link (demonstração)
                  </Button>
                )}
                <Button variant="link" onClick={() => setModo('entrar')}>
                  Voltar a entrar
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </div>
        <footer className="pt-10">
          <Credito />
        </footer>
      </main>
    </div>
  )
}
