import { ArrowLeftIcon, LinkSimpleIcon, TagIcon } from '@phosphor-icons/react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ORIGEM_ARTIGO, TIPO_ARTIGO, unidade } from '@/modules/referencias'
import { Erro, Vazio } from '@/shared/ui/Estados'
import { Aviso } from '@/shared/ui/Layout'
import { Tag } from '@/shared/ui/Tag'
import { useArtigo } from '../api'
import { EtiquetaEstadoPreco } from '../components/EstadoPreco'
import { DadosArtigo, LigacoesArtigo, OndeUsado, PrecosDoArtigo, StockArtigo } from '../components/SeccoesArtigo'

function Voltar() {
  return (
    <Link to="/precos" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" /> Base de preços
    </Link>
  )
}

/** Aviso de artigo inativo; se foi fundido, liga ao artigo que o absorveu. */
function AvisoInativo({ fundidoEm }: { fundidoEm: string | null }) {
  const destino = useArtigo(fundidoEm ?? undefined)
  if (!fundidoEm) {
    return <Aviso tom="neutral" titulo="Artigo inativo">Não aparece na lista por omissão nem é escolhido em composições novas.</Aviso>
  }
  return (
    <Aviso
      tom="neutral"
      icone={<LinkSimpleIcon />}
      titulo="Este artigo foi fundido noutro"
      acoes={
        destino.data && (
          <Button size="sm" variant="outline" asChild>
            <Link to={`/precos/${destino.data.id}`}>Abrir {destino.data.codigo}</Link>
          </Button>
        )
      }
    >
      Os preços e o stock passaram para {destino.data ? <strong>{destino.data.descricao}</strong> : 'o artigo que o absorveu'}. Este registo fica só para consulta.
    </Aviso>
  )
}

/** T11 · Detalhe do artigo: dados, ligações, histórico de preços, onde é usado e stock. */
export function ArtigoPage() {
  const { artigoId } = useParams()
  const q = useArtigo(artigoId)

  if (q.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-8 w-[460px]" />
        <Skeleton className="h-4 w-[240px]" />
        <div className="mt-4 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6">
          <Skeleton className="h-[420px]" />
          <Skeleton className="h-[420px]" />
        </div>
      </div>
    )
  }
  if (q.isError) return <Erro erro={q.error} aoTentar={() => void q.refetch()} />
  const a = q.data
  if (!a) {
    return (
      <Vazio
        icone={<TagIcon />}
        titulo="Artigo não encontrado"
        descricao="O artigo pode ter sido fundido noutro ou o endereço está errado."
        acoes={
          <Button asChild>
            <Link to="/precos">Ver base de preços</Link>
          </Button>
        }
      />
    )
  }

  return (
    <>
      <header className="mb-6">
        <Voltar />
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="rounded-md border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground tabular">{a.codigo}</span>
          <Tag tom="outline">{TIPO_ARTIGO[a.tipo]}</Tag>
          <Tag tom={a.origem === 'odoo' ? 'sage' : a.origem === 'manual' ? 'bronze' : 'outline'}>Origem {ORIGEM_ARTIGO[a.origem]}</Tag>
          {!a.ativo && <Tag tom="neutral">{a.fundido_em ? 'Fundido' : 'Inativo'}</Tag>}
          <EtiquetaEstadoPreco artigo={a} />
        </div>
        <h1 className="font-display text-[26px] leading-tight font-semibold">{a.descricao}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Unidade {unidade(a.unidade)}
          {a.capitulo_nome && <span>, {a.capitulo_nome}</span>}
        </p>
      </header>

      {!a.ativo && (
        <div className="mb-6">
          <AvisoInativo fundidoEm={a.fundido_em} />
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6 max-xl:grid-cols-1">
        <div className="flex flex-col gap-6">
          <PrecosDoArtigo artigo={a} />
          <OndeUsado artigo={a} />
        </div>
        <div className="flex flex-col gap-6">
          <DadosArtigo artigo={a} />
          <LigacoesArtigo artigo={a} />
          <StockArtigo artigo={a} />
        </div>
      </div>
    </>
  )
}
