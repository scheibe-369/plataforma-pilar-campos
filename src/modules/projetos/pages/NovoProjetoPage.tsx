import { useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArmchairIcon,
  ArrowLeftIcon,
  BuildingsIcon,
  CheckCircleIcon,
  FileArrowUpIcon,
  FilePdfIcon,
  ImageIcon,
  ListChecksIcon,
  MicrosoftExcelLogoIcon,
  NotePencilIcon,
} from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { TipoProjeto } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { CampoData } from '@/shared/ui/CampoData'
import { Campo, CabecalhoPagina, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { mola } from '@/shared/ui/motion'
import { useCriarProjeto } from '../api'

type Inicio = 'plantas' | 'promob' | 'imagem' | 'excel' | 'branco'

const INICIOS: { valor: Inicio; titulo: string; descricao: string; tipos: TipoProjeto[]; Icone: typeof FilePdfIcon; destino: (id: string) => string }[] = [
  {
    valor: 'plantas',
    titulo: 'Enviar plantas (PDF)',
    descricao: 'A IA lê as folhas e propõe o mapa de quantidades.',
    tipos: ['obra'],
    Icone: FilePdfIcon,
    destino: (id) => `/projetos/${id}/ficheiros?enviar=planta`,
  },
  {
    valor: 'promob',
    titulo: 'Enviar listagem do Promob',
    descricao: 'Excel, CSV ou texto exportado do Promob.',
    tipos: ['mobiliario'],
    Icone: ListChecksIcon,
    destino: (id) => `/projetos/${id}/ficheiros?enviar=listagem_promob`,
  },
  {
    valor: 'imagem',
    titulo: 'Enviar imagem com medidas',
    descricao: 'Estimativa rápida a partir de um esboço ou fotografia.',
    tipos: ['mobiliario'],
    Icone: ImageIcon,
    destino: (id) => `/projetos/${id}/ficheiros?enviar=imagem`,
  },
  {
    valor: 'excel',
    titulo: 'Importar mapa de quantidades (Excel)',
    descricao: 'Já tem o mapa feito: indica as colunas e importa.',
    tipos: ['obra', 'mobiliario'],
    Icone: MicrosoftExcelLogoIcon,
    destino: (id) => `/projetos/${id}/quantificacao?importar=1`,
  },
  {
    valor: 'branco',
    titulo: 'Começar com o mapa em branco',
    descricao: 'Introduz as linhas à mão.',
    tipos: ['obra', 'mobiliario'],
    Icone: NotePencilIcon,
    destino: (id) => `/projetos/${id}/quantificacao`,
  },
]

function CartaoEscolha({
  ativo,
  aoEscolher,
  icone,
  titulo,
  descricao,
  grande,
}: {
  ativo: boolean
  aoEscolher: () => void
  icone: ReactNode
  titulo: string
  descricao: string
  grande?: boolean
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={aoEscolher}
      whileTap={{ scale: 0.985 }}
      className={cn(
        'relative flex w-full items-start gap-3.5 rounded-xl border bg-card text-left transition-[border-color,box-shadow,background-color] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40',
        grande ? 'p-5' : 'px-4 py-3.5',
        ativo ? 'border-sage-500 bg-sage-50/60 shadow-[0_0_0_3px] shadow-sage-500/15' : 'hover:border-sage-500/40 hover:bg-sage-50/40',
      )}
    >
      <span
        className={cn(
          'grid shrink-0 place-items-center rounded-lg transition-colors duration-200',
          grande ? 'size-11 [&_svg]:size-6' : 'size-9 [&_svg]:size-5',
          ativo ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
        )}
      >
        {icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block font-medium text-foreground', grande ? 'font-display text-[15px]' : 'text-sm')}>{titulo}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{descricao}</span>
      </span>
      <AnimatePresence>
        {ativo && (
          <motion.span initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={mola} className="text-sage-700">
            <CheckCircleIcon weight="fill" className="size-5" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

/** T3 · Novo projeto: criar o projeto e dizer como começa. */
export function NovoProjetoPage() {
  const navegar = useNavigate()
  const criar = useCriarProjeto()
  const [tipo, setTipo] = useState<TipoProjeto | null>(null)
  const [inicio, setInicio] = useState<Inicio | null>(null)
  const [nome, setNome] = useState('')
  const [cliente, setCliente] = useState('')
  const [contacto, setContacto] = useState('')
  const [dataInicio, setDataInicio] = useState<string | null>(null)
  const [notas, setNotas] = useState('')
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const opcoes = INICIOS.filter((o) => tipo && o.tipos.includes(tipo))
  const erros = {
    nome: tentou && !nome.trim() ? 'Indique o nome do projeto.' : null,
    cliente: tentou && !cliente.trim() ? 'Indique o nome do cliente.' : null,
    tipo: tentou && !tipo ? 'Escolha o tipo de projeto.' : null,
    inicio: tentou && !inicio ? 'Escolha como quer começar.' : null,
  }

  function escolherTipo(t: TipoProjeto) {
    setTipo(t)
    if (inicio && !INICIOS.find((o) => o.valor === inicio)?.tipos.includes(t)) setInicio(null)
  }

  async function submeter(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    setErro(null)
    if (!nome.trim() || !cliente.trim() || !tipo || !inicio) return
    try {
      const p = await criar.mutateAsync({
        nome: nome.trim(),
        cliente_nome: cliente.trim(),
        cliente_contacto: contacto.trim() || null,
        tipo,
        data_inicio: dataInicio,
        notas: notas.trim() || null,
      })
      toast.success(`Projeto ${p.codigo} criado`, { description: p.nome })
      navegar(INICIOS.find((o) => o.valor === inicio)!.destino(p.id))
    } catch (err) {
      setErro(mensagemDeErro(err))
    }
  }

  return (
    <form onSubmit={submeter} noValidate>
      <CabecalhoPagina
        antes={
          <Link to="/projetos" className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeftIcon className="size-3.5" /> Projetos
          </Link>
        }
        titulo="Novo projeto"
        descricao="Os dados do cliente e o tipo de projeto. O código é gerado automaticamente."
      />

      <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-6 max-lg:grid-cols-1">
        <div className="flex flex-col gap-6">
          <Cartao>
            <CartaoCabecalho titulo="Tipo de projeto" descricao="Não se altera depois de criar." />
            <div role="radiogroup" aria-label="Tipo de projeto" className="grid grid-cols-2 gap-3 p-5">
              <CartaoEscolha
                grande
                ativo={tipo === 'obra'}
                aoEscolher={() => escolherTipo('obra')}
                icone={<BuildingsIcon />}
                titulo="Obra"
                descricao="Construção ou remodelação, a partir de plantas."
              />
              <CartaoEscolha
                grande
                ativo={tipo === 'mobiliario'}
                aoEscolher={() => escolherTipo('mobiliario')}
                icone={<ArmchairIcon />}
                titulo="Mobiliário"
                descricao="Cozinhas, roupeiros e mobiliário por medida."
              />
              {erros.tipo && <p className="col-span-2 text-xs font-medium text-danger">{erros.tipo}</p>}
            </div>
          </Cartao>

          <Cartao>
            <CartaoCabecalho titulo="Dados do projeto" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 p-5">
              <Campo rotulo="Nome do projeto" htmlFor="nome" obrigatorio erro={erros.nome} className="col-span-2">
                <Input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Moradia T3 no Kilamba" aria-invalid={!!erros.nome || undefined} />
              </Campo>
              <Campo rotulo="Nome do cliente" htmlFor="cliente" obrigatorio erro={erros.cliente}>
                <Input id="cliente" value={cliente} onChange={(e) => setCliente(e.target.value)} aria-invalid={!!erros.cliente || undefined} />
              </Campo>
              <Campo rotulo="Contacto do cliente" htmlFor="contacto" ajuda="Telefone ou e-mail.">
                <Input id="contacto" value={contacto} onChange={(e) => setContacto(e.target.value)} />
              </Campo>
              <Campo rotulo="Data prevista de início" htmlFor="data" ajuda="Opcional. Usada no cronograma.">
                <CampoData id="data" valor={dataInicio} aoMudar={setDataInicio} />
              </Campo>
              <div />
              <Campo rotulo="Notas" htmlFor="notas" className="col-span-2">
                <Textarea id="notas" value={notas} onChange={(e) => setNotas(e.target.value)} rows={3} />
              </Campo>
            </div>
          </Cartao>
        </div>

        <div className="flex flex-col gap-6">
          <Cartao className="lg:sticky lg:top-7">
            <CartaoCabecalho titulo="Como quer começar?" descricao={tipo ? 'Escolha uma opção. Pode juntar outras fontes depois.' : 'Escolha primeiro o tipo de projeto.'} />
            <div role="radiogroup" aria-label="Como quer começar" className="flex flex-col gap-2.5 p-5">
              {!tipo && (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
                  <FileArrowUpIcon className="size-6" />
                  As opções dependem do tipo de projeto.
                </div>
              )}
              <AnimatePresence mode="popLayout" initial={false}>
                {opcoes.map((o, i) => (
                  <motion.div
                    key={o.valor}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                    exit={{ opacity: 0, scale: 0.98 }}
                  >
                    <CartaoEscolha ativo={inicio === o.valor} aoEscolher={() => setInicio(o.valor)} icone={<o.Icone />} titulo={o.titulo} descricao={o.descricao} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {erros.inicio && tipo && <p className="text-xs font-medium text-danger">{erros.inicio}</p>}
            </div>
            <div className="flex flex-col gap-3 border-t px-5 py-4">
              {erro && (
                <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
                  {erro}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => navegar('/projetos')}>
                  Cancelar
                </Button>
                <Button type="submit" loading={criar.isPending}>
                  Criar projeto
                </Button>
              </div>
            </div>
          </Cartao>
        </div>
      </div>
    </form>
  )
}
