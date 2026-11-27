import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { EnvelopeSimpleIcon, UserPlusIcon, UsersIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useSessao } from '@/modules/auth'
import { useUtilizadores } from '@/modules/referencias'
import type { Utilizador } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro, toastErro } from '@/shared/lib/erros'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { Campo, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { useAtivarUtilizador, useConvidarUtilizador } from '../api'

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/)
  return `${p[0]?.[0] ?? ''}${p.length > 1 ? p[p.length - 1][0] : ''}`.toUpperCase()
}

/** Secção 3 · Utilizadores. Não há perfis: todos podem tudo. */
export function SeccaoUtilizadores() {
  const q = useUtilizadores()
  const { sessao } = useSessao()
  const ativar = useAtivarUtilizador()
  const [convidar, setConvidar] = useState(false)
  const [aMudar, setAMudar] = useState<string | null>(null)

  async function alternar(u: Utilizador, ativo: boolean) {
    setAMudar(u.id)
    try {
      await ativar.mutateAsync({ id: u.id, ativo })
      toast.success(ativo ? `${u.nome} foi ativado` : `${u.nome} foi desativado`, {
        description: ativo ? 'Volta a poder entrar na plataforma.' : 'Deixa de poder entrar na plataforma.',
      })
    } catch (e) {
      toastErro(e)
    } finally {
      setAMudar(null)
    }
  }

  const ativos = q.data?.filter((u) => u.ativo).length ?? 0

  return (
    <Cartao id="utilizadores" className="scroll-mt-6">
      <CartaoCabecalho
        titulo="Utilizadores"
        descricao="Não há perfis: todos os utilizadores ativos podem fazer tudo. Não há registo aberto."
        acoes={
          <Button size="sm" onClick={() => setConvidar(true)}>
            <UserPlusIcon />
            Convidar utilizador
          </Button>
        }
      />
      {q.isPending ? (
        <div className="flex flex-col gap-2 p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : q.isError ? (
        <Erro erro={q.error} aoTentar={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <Vazio
          compacto
          icone={<UsersIcon />}
          titulo="Ainda não há utilizadores"
          descricao="Convide a equipa por e-mail."
          acoes={
            <Button size="sm" onClick={() => setConvidar(true)}>
              Convidar utilizador
            </Button>
          }
        />
      ) : (
        <>
          <ul className="divide-y">
            {q.data.map((u, i) => {
              const eu = u.id === sessao?.utilizador_id
              const interruptor = (
                <Switch
                  checked={u.ativo}
                  disabled={eu || aMudar === u.id}
                  onCheckedChange={(v) => void alternar(u, v)}
                  aria-label={u.ativo ? `Desativar ${u.nome}` : `Ativar ${u.nome}`}
                />
              )
              return (
                <motion.li
                  key={u.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.25, ease: EASE_OUT }}
                  className={cn('flex items-center gap-3 px-5 py-3 transition-opacity', !u.ativo && 'opacity-60')}
                >
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-full font-display text-[13px] font-semibold',
                      u.ativo ? 'bg-sage-100 text-sage-700' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {iniciais(u.nome)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate text-sm font-medium text-foreground">
                      {u.nome}
                      {eu && <Tag tom="sage">Você</Tag>}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground">{u.email}</p>
                  </div>
                  <Tag tom={u.ativo ? 'ok' : 'outline'}>{u.ativo ? 'Ativo' : 'Inativo'}</Tag>
                  {eu ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span tabIndex={0} className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40">
                          {interruptor}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="left">Não pode desativar o seu próprio utilizador.</TooltipContent>
                    </Tooltip>
                  ) : (
                    interruptor
                  )}
                </motion.li>
              )
            })}
          </ul>
          <p className="border-t px-5 py-3 text-xs text-muted-foreground tabular">
            {ativos === 1 ? '1 utilizador ativo' : `${ativos} utilizadores ativos`} de {q.data.length}
          </p>
        </>
      )}
      <DialogoConvite aberto={convidar} aoMudar={setConvidar} />
    </Cartao>
  )
}

function DialogoConvite({ aberto, aoMudar }: { aberto: boolean; aoMudar: (v: boolean) => void }) {
  const convidar = useConvidarUtilizador()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const erroNome = tentou && !nome.trim() ? 'Indique o nome.' : null
  const erroEmail = tentou && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ? 'Indique um e-mail válido.' : null

  function fechar(v: boolean) {
    if (convidar.isPending) return
    aoMudar(v)
    if (!v) {
      setNome('')
      setEmail('')
      setTentou(false)
      setErro(null)
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    setErro(null)
    if (!nome.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return
    try {
      const u = await convidar.mutateAsync({ nome: nome.trim(), email: email.trim() })
      toast.success('Convite enviado', { description: `${u.nome} vai receber um e-mail em ${u.email} para definir a palavra-passe.` })
      fechar(false)
    } catch (err) {
      setErro(mensagemDeErro(err))
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={fechar}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Convidar utilizador</DialogTitle>
            <DialogDescription>A pessoa recebe um e-mail com um link para definir a palavra-passe e entrar.</DialogDescription>
          </DialogHeader>
          <Campo rotulo="Nome" htmlFor="conv-nome" obrigatorio erro={erroNome}>
            <Input id="conv-nome" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus aria-invalid={!!erroNome || undefined} />
          </Campo>
          <Campo rotulo="E-mail" htmlFor="conv-email" obrigatorio erro={erroEmail}>
            <Input id="conv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!erroEmail || undefined} />
          </Campo>
          {erro && (
            <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
              {erro}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => fechar(false)} disabled={convidar.isPending}>
              Cancelar
            </Button>
            <Button type="submit" loading={convidar.isPending}>
              <EnvelopeSimpleIcon />
              Enviar convite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
