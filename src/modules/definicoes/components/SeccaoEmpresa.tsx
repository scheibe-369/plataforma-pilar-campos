import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ImageSquareIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { backend, type Definicoes } from '@/shared/api'
import { mensagemDeErro, toastErro } from '@/shared/lib/erros'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'
import { Campo, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { ZonaEnvio } from '@/shared/ui/ZonaEnvio'
import { useGuardarDefinicoes, useLogotipo } from '../api'
import { AvisoSairSemGuardar, RodapeFormulario } from './comum'

type FormEmpresa = Pick<Definicoes, 'empresa_nome' | 'empresa_nif' | 'empresa_morada' | 'empresa_contactos' | 'condicoes_proposta'>

const CAMPOS: (keyof FormEmpresa)[] = ['empresa_nome', 'empresa_nif', 'empresa_morada', 'empresa_contactos', 'condicoes_proposta']
const CAMINHO_LOGO = 'logotipo.png'

function doRegisto(d: Definicoes): FormEmpresa {
  return {
    empresa_nome: d.empresa_nome ?? '',
    empresa_nif: d.empresa_nif ?? '',
    empresa_morada: d.empresa_morada ?? '',
    empresa_contactos: d.empresa_contactos ?? '',
    condicoes_proposta: d.condicoes_proposta ?? '',
  }
}

/** Secção 1 · Empresa: dados que aparecem no cabeçalho da proposta. */
export function SeccaoEmpresa({ definicoes, aCarregar }: { definicoes: Definicoes | null; aCarregar: boolean }) {
  const guardar = useGuardarDefinicoes()
  const [form, setForm] = useState<FormEmpresa | null>(null)
  const [tentou, setTentou] = useState(false)
  const original = definicoes ? doRegisto(definicoes) : null
  const sujo = !!form && !!original && CAMPOS.some((c) => form[c].trim() !== original[c].trim())
  const sujoRef = useRef(sujo)
  sujoRef.current = sujo

  useEffect(() => {
    if (definicoes && !sujoRef.current) setForm(doRegisto(definicoes))
  }, [definicoes])

  const erroNome = tentou && form && !form.empresa_nome.trim() ? 'Indique o nome da empresa.' : null

  async function submeter(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!definicoes || !form || !form.empresa_nome.trim()) return
    try {
      await guardar.mutateAsync({
        id: definicoes.id,
        alteracoes: Object.fromEntries(CAMPOS.map((c) => [c, form[c].trim()])) as Partial<Definicoes>,
      })
      sujoRef.current = false
      setTentou(false)
      toast.success('Dados da empresa guardados')
    } catch (err) {
      toastErro(err)
    }
  }

  const muda = (c: keyof FormEmpresa) => (v: string) => setForm((f) => (f ? { ...f, [c]: v } : f))

  return (
    <Cartao id="empresa" className="scroll-mt-6">
      <CartaoCabecalho titulo="Empresa" descricao="Aparece no cabeçalho da proposta enviada ao cliente." />
      {aCarregar || !form ? (
        <div className="grid grid-cols-2 gap-4 p-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : (
        <form onSubmit={submeter} noValidate>
          <div className="grid grid-cols-[minmax(0,1fr)_240px] gap-6 p-5 max-lg:grid-cols-1">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <Campo rotulo="Nome da empresa" htmlFor="emp-nome" obrigatorio erro={erroNome} className="col-span-2">
                <Input id="emp-nome" value={form.empresa_nome} onChange={(e) => muda('empresa_nome')(e.target.value)} aria-invalid={!!erroNome || undefined} />
              </Campo>
              <Campo rotulo="NIF" htmlFor="emp-nif">
                <Input id="emp-nif" value={form.empresa_nif} onChange={(e) => muda('empresa_nif')(e.target.value)} className="tabular" />
              </Campo>
              <Campo rotulo="Contactos" htmlFor="emp-contactos" ajuda="Telefone e e-mail, como devem aparecer na proposta.">
                <Input id="emp-contactos" value={form.empresa_contactos} onChange={(e) => muda('empresa_contactos')(e.target.value)} />
              </Campo>
              <Campo rotulo="Morada" htmlFor="emp-morada" className="col-span-2">
                <Input id="emp-morada" value={form.empresa_morada} onChange={(e) => muda('empresa_morada')(e.target.value)} />
              </Campo>
              <Campo
                rotulo="Condições da proposta"
                htmlFor="emp-condicoes"
                className="col-span-2"
                ajuda="Texto inicial das condições de cada orçamento novo. Em cada orçamento pode ser ajustado no rascunho."
              >
                <Textarea id="emp-condicoes" rows={6} value={form.condicoes_proposta} onChange={(e) => muda('condicoes_proposta')(e.target.value)} />
              </Campo>
            </div>
            <Logotipo definicoes={definicoes!} />
          </div>
          <RodapeFormulario sujo={sujo} aGuardar={guardar.isPending} aoRepor={() => definicoes && setForm(doRegisto(definicoes))} />
          <AvisoSairSemGuardar sujo={sujo} />
        </form>
      )}
    </Cartao>
  )
}

/** Logótipo: pré-visualização por URL assinado e troca por envio para `sistema/logotipo.png`. */
function Logotipo({ definicoes }: { definicoes: Definicoes }) {
  const url = useLogotipo(definicoes.logotipo_caminho)
  const guardar = useGuardarDefinicoes()
  const [local, setLocal] = useState<string | null>(null)
  const [progresso, setProgresso] = useState<number | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => () => {
    if (local) URL.revokeObjectURL(local)
  }, [local])

  async function enviar(ficheiro: File) {
    setErro(null)
    setProgresso(0)
    try {
      await backend.storage.enviar('sistema', CAMINHO_LOGO, ficheiro, setProgresso)
      if (definicoes.logotipo_caminho !== CAMINHO_LOGO) await guardar.mutateAsync({ id: definicoes.id, alteracoes: { logotipo_caminho: CAMINHO_LOGO } })
      setLocal(URL.createObjectURL(ficheiro))
      toast.success('Logótipo atualizado', { description: 'Vai aparecer nas propostas exportadas a partir de agora.' })
    } catch (e) {
      setErro(mensagemDeErro(e, 'Não foi possível enviar o logótipo.'))
    } finally {
      setProgresso(null)
    }
  }

  const fonte = local ?? url.data ?? null
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium text-foreground">Logótipo</span>
      <div className="relative grid h-32 place-items-center overflow-hidden rounded-xl border bg-[repeating-conic-gradient(#f1f3f0_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] p-4">
        <AnimatePresence mode="wait">
          {fonte ? (
            <motion.img
              key={fonte}
              src={fonte}
              alt="Logótipo da empresa"
              loading="lazy"
              decoding="async"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="max-h-full max-w-full object-contain"
            />
          ) : url.isPending && definicoes.logotipo_caminho ? (
            <Skeleton key="s" className="h-16 w-40" />
          ) : (
            <motion.span key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
              <ImageSquareIcon className="size-6" />
              Sem logótipo
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {progresso !== null ? (
        <div className="rounded-lg border px-3 py-2.5">
          <p className="mb-1.5 text-xs text-muted-foreground">A enviar o logótipo</p>
          <BarraProgresso atual={Math.round(progresso * 100)} total={100} rotulo="Envio do logótipo" />
        </div>
      ) : (
        <ZonaEnvio
          compacta
          aceitar="image/png,image/jpeg,image/webp"
          extensoes={['png', 'jpg', 'jpeg', 'webp']}
          tamanhoMax={5 * 1024 * 1024}
          titulo={fonte ? 'Trocar logótipo' : 'Enviar logótipo'}
          descricao="PNG, JPG ou WEBP, até 5 MB."
          aoEscolher={([f]) => void enviar(f)}
          aoRecusar={setErro}
          className="py-4"
        />
      )}
      {erro && (
        <p role="alert" className="text-xs font-medium text-danger">
          {erro}
        </p>
      )}
    </div>
  )
}
