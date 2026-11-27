import { motion } from 'motion/react'
import { BuildingsIcon, DatabaseIcon, FlaskIcon, LinkSimpleIcon, PlugsConnectedIcon, SlidersIcon, UsersIcon } from '@phosphor-icons/react'
import { Navigate, useLocation, useParams } from 'react-router'
import { useDefinicoes } from '@/modules/referencias'
import { backend } from '@/shared/api'
import { Erro } from '@/shared/ui/Estados'
import { CabecalhoPagina } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { NavSeccoes, type SeccaoNav } from '../components/NavSeccoes'
import { SeccaoBc3 } from '../components/SeccaoBc3'
import { SeccaoDemonstracao } from '../components/SeccaoDemonstracao'
import { SeccaoEmpresa } from '../components/SeccaoEmpresa'
import { SeccaoLigacoes } from '../components/SeccaoLigacoes'
import { SeccaoOdoo } from '../components/SeccaoOdoo'
import { SeccaoUtilizadores } from '../components/SeccaoUtilizadores'
import { SeccaoValores } from '../components/SeccaoValores'

const SECCOES: SeccaoNav[] = [
  { id: 'empresa', rotulo: 'Empresa', descricao: 'Dados e logótipo da proposta', Icone: BuildingsIcon },
  { id: 'valores', rotulo: 'Valores por omissão', descricao: 'Margem, IVA, prazos e stock', Icone: SlidersIcon },
  { id: 'utilizadores', rotulo: 'Utilizadores', descricao: 'Equipa e convites', Icone: UsersIcon },
  { id: 'odoo', rotulo: 'Odoo', descricao: 'Sincronização diária', Icone: PlugsConnectedIcon },
  { id: 'bc3', rotulo: 'Banco de preços (BC3)', descricao: 'Importar ficheiro .bc3', Icone: DatabaseIcon },
  { id: 'ligacoes', rotulo: 'Ligar BC3 e Odoo', descricao: 'Pares propostos pela IA', Icone: LinkSimpleIcon },
  ...(backend.reporDemonstracao ? [{ id: 'demonstracao', rotulo: 'Demonstração', descricao: 'Repor os dados de exemplo', Icone: FlaskIcon }] : []),
]

const PRIMEIRA = SECCOES[0].id

function Conteudo({ seccao }: { seccao: string }) {
  const def = useDefinicoes()
  if ((seccao === 'empresa' || seccao === 'valores') && def.isError) return <Erro erro={def.error} aoTentar={() => void def.refetch()} />
  switch (seccao) {
    case 'empresa':
      return <SeccaoEmpresa definicoes={def.data ?? null} aCarregar={def.isPending} />
    case 'valores':
      return <SeccaoValores definicoes={def.data ?? null} aCarregar={def.isPending} />
    case 'utilizadores':
      return <SeccaoUtilizadores />
    case 'odoo':
      return <SeccaoOdoo />
    case 'bc3':
      return <SeccaoBc3 />
    case 'ligacoes':
      return <SeccaoLigacoes />
    default:
      return <SeccaoDemonstracao />
  }
}

/** T14 · Definições: configurar a plataforma, uma secção de cada vez. */
export function DefinicoesPage() {
  const { seccao } = useParams()
  const { hash } = useLocation()

  // `/definicoes` abre a primeira secção; ligações antigas com âncora (`#bc3`) abrem a secção certa.
  if (!seccao) {
    const ancora = decodeURIComponent(hash.slice(1))
    return <Navigate to={`/definicoes/${SECCOES.some((s) => s.id === ancora) ? ancora : PRIMEIRA}`} replace />
  }
  if (!SECCOES.some((s) => s.id === seccao)) return <Navigate to={`/definicoes/${PRIMEIRA}`} replace />

  return (
    <>
      <CabecalhoPagina titulo="Definições" descricao="Empresa, valores por omissão, utilizadores e ligações ao Odoo e ao banco de preços." />
      <div className="grid grid-cols-[232px_minmax(0,1fr)] items-start gap-8">
        <NavSeccoes seccoes={SECCOES} ativa={seccao} />
        <motion.div key={seccao} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE_OUT }} className="min-w-0">
          <Conteudo seccao={seccao} />
        </motion.div>
      </div>
    </>
  )
}
