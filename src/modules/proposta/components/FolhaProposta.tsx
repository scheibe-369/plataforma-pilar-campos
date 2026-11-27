import { motion } from 'motion/react'
import curva from '@/assets/brand/curva.svg'
import { Skeleton } from '@/components/ui/skeleton'
import { TIPO_PROJETO, unidade } from '@/modules/referencias'
import type { Definicoes, Orcamento, Projeto } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { formatData, formatKz, formatPct, formatQtd } from '@/shared/lib/format'
import { EASE_OUT } from '@/shared/ui/motion'
import type { CapituloProposta } from '../utils/dados'
import { dataProposta, numeroProposta } from '../utils/dados'

/**
 * Pré-visualização da versão do cliente, em folha A4 (PRD T8).
 * No ecrã é uma folha com sombra; na impressão (PDF) ocupa a página, sem menu nem botões.
 */
export function FolhaProposta({
  projeto,
  orc,
  definicoes,
  logotipoUrl,
  logotipoACarregar,
  capitulos,
  soTotais,
  rascunho,
}: {
  projeto: Projeto
  orc: Orcamento
  definicoes: Definicoes | null
  logotipoUrl: string | null
  logotipoACarregar: boolean
  capitulos: CapituloProposta[]
  soTotais: boolean
  rascunho: boolean
}) {
  const temEstimativas = capitulos.some((c) => c.linhas.some((l) => l.e_estimativa))
  const condicoes = (orc.condicoes ?? '').split('\n').filter((x) => x.trim())

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      aria-label="Pré-visualização da proposta"
      className="print-root relative mx-auto w-[794px] max-w-full overflow-hidden rounded-[3px] bg-white px-14 pt-12 pb-14 text-[12.5px] leading-relaxed text-[#262a27] shadow-pop ring-1 ring-black/5 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
    >
      {rascunho && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <span className="-rotate-[28deg] font-display text-[132px] font-bold tracking-tight text-[#2c302d]/[0.06] select-none">Rascunho</span>
        </div>
      )}

      {/* Cabeçalho com o timbre da marca */}
      <header className="relative mb-8 flex items-start justify-between gap-6">
        <img src={curva} alt="" aria-hidden className="pointer-events-none absolute -top-12 -left-14 w-[330px] max-w-none opacity-90 select-none" />
        <div className="relative pt-1">
          {logotipoACarregar ? (
            <Skeleton className="h-[78px] w-[150px]" />
          ) : logotipoUrl ? (
            <img src={logotipoUrl} alt={definicoes?.empresa_nome ?? 'Logótipo'} className="h-[80px] w-auto object-contain" />
          ) : (
            <p className="font-display text-xl font-semibold">{definicoes?.empresa_nome}</p>
          )}
        </div>
        <div className="relative text-right">
          <p className="font-display text-[22px] font-semibold tracking-tight text-[#2c302d]">Proposta</p>
          <p className="mt-1 text-[12px] text-[#5f6862]">
            N.º <span className="font-medium text-[#262a27] tabular">{numeroProposta(projeto, orc)}</span>
          </p>
          <p className="text-[12px] text-[#5f6862]">
            Data <span className="font-medium text-[#262a27] tabular">{dataProposta(orc)}</span>
          </p>
        </div>
      </header>

      {/* Empresa, cliente e projeto */}
      <section className="mb-7 grid grid-cols-2 gap-6 border-t border-[#cdb68a]/70 pt-5">
        <div>
          <p className="mb-1 text-[10.5px] font-semibold tracking-[0.08em] text-[#947b4e] uppercase">De</p>
          <p className="font-semibold">{definicoes?.empresa_nome}</p>
          {definicoes?.empresa_nif && <p className="text-[#5f6862]">NIF {definicoes.empresa_nif}</p>}
          <p className="text-[#5f6862]">{definicoes?.empresa_morada}</p>
          <p className="text-[#5f6862]">{definicoes?.empresa_contactos}</p>
        </div>
        <div>
          <p className="mb-1 text-[10.5px] font-semibold tracking-[0.08em] text-[#947b4e] uppercase">Para</p>
          <p className="font-semibold">{projeto.cliente_nome}</p>
          {projeto.cliente_contacto && <p className="text-[#5f6862]">{projeto.cliente_contacto}</p>}
          <p className="mt-2 font-medium">{projeto.nome}</p>
          <p className="text-[#5f6862]">
            {TIPO_PROJETO[projeto.tipo]} · {projeto.codigo}
            {projeto.data_inicio && ` · início previsto ${formatData(projeto.data_inicio)}`}
          </p>
        </div>
      </section>

      {/* Capítulos */}
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-b-2 border-[#2c302d] text-left text-[10.5px] font-semibold tracking-[0.04em] text-[#5f6862] uppercase">
            <th className="py-2 pr-3 font-semibold">{soTotais ? 'Capítulo' : 'Descrição'}</th>
            {!soTotais && (
              <>
                <th className="w-[44px] px-2 py-2 font-semibold">Un.</th>
                <th className="w-[74px] px-2 py-2 text-right font-semibold">Qtd.</th>
                <th className="w-[112px] px-2 py-2 text-right font-semibold">Preço unit.</th>
              </>
            )}
            <th className="w-[124px] py-2 pl-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        {capitulos.map((c) =>
          soTotais ? (
            <tbody key={c.capitulo_id}>
              <tr className="border-b border-[#e3e6e1]">
                <td className="py-2.5 pr-3">
                  <span className="mr-2 text-[#947b4e] tabular">{c.codigo}</span>
                  <span className="font-medium">{c.nome}</span>
                </td>
                <td className="py-2.5 pl-2 text-right font-medium whitespace-nowrap tabular">{formatKz(c.subtotal)}</td>
              </tr>
            </tbody>
          ) : (
            <tbody key={c.capitulo_id} className="print-avoid-break">
              <tr className="bg-[#f2f6f1]">
                <td colSpan={5} className="px-2 py-2 font-semibold">
                  <span className="mr-2 text-[#947b4e] tabular">{c.codigo}</span>
                  {c.nome}
                </td>
              </tr>
              {c.linhas.map((l, i) => (
                <tr key={`${c.capitulo_id}-${i}`} className="border-b border-[#eceeea] align-top">
                  <td className="py-1.5 pr-3 pl-2">
                    {l.descricao}
                    {l.e_estimativa && <span className="text-[#b04f0f]"> *</span>}
                  </td>
                  <td className="px-2 py-1.5 text-[#5f6862]">{unidade(l.unidade)}</td>
                  <td className="px-2 py-1.5 text-right tabular">{formatQtd(l.quantidade)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap tabular">{formatKz(l.preco_venda_unit)}</td>
                  <td className="py-1.5 pl-2 text-right whitespace-nowrap tabular">{formatKz(l.total_venda)}</td>
                </tr>
              ))}
              <tr>
                <td colSpan={4} className="pt-1.5 pb-4 pr-2 text-right text-[11.5px] text-[#5f6862]">
                  Subtotal {c.nome}
                </td>
                <td className="pt-1.5 pb-4 pl-2 text-right font-semibold whitespace-nowrap tabular">{formatKz(c.subtotal)}</td>
              </tr>
            </tbody>
          ),
        )}
        {orc.total_ocultos_venda > 0 && (
          <tbody>
            <tr className="border-b border-[#e3e6e1]">
              <td colSpan={soTotais ? 1 : 4} className="py-2.5 pr-3 pl-2 font-medium">
                Outros encargos
              </td>
              <td className="py-2.5 pl-2 text-right font-medium whitespace-nowrap tabular">{formatKz(orc.total_ocultos_venda)}</td>
            </tr>
          </tbody>
        )}
      </table>

      {/* Totais */}
      <section className="print-avoid-break mt-6 ml-auto w-[300px]">
        <dl className="flex flex-col gap-1.5">
          <div className="flex justify-between gap-4">
            <dt className="text-[#5f6862]">Total sem IVA</dt>
            <dd className="tabular">{formatKz(orc.total_venda)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#5f6862]">IVA ({formatPct(orc.iva_pct)})</dt>
            <dd className="tabular">{formatKz(orc.total_iva)}</dd>
          </div>
        </dl>
        <div className="mt-3 flex items-baseline justify-between gap-4 rounded-[4px] bg-[#2c302d] px-4 py-3 text-white">
          <span className="text-[12px] text-white/75">Total com IVA</span>
          <span className="font-display text-[17px] font-semibold tabular">{formatKz(orc.total_com_iva)}</span>
        </div>
      </section>

      {temEstimativas && !soTotais && (
        <p className="mt-4 text-[11px] text-[#5f6862]">* Quantidades estimadas, a confirmar com o levantamento em obra.</p>
      )}

      {condicoes.length > 0 && (
        <section className="print-avoid-break mt-8 border-t border-[#e3e6e1] pt-5">
          <p className="mb-2 font-display text-[13px] font-semibold">Condições</p>
          <ul className="flex flex-col gap-1 text-[11.5px] text-[#3d433f]">
            {condicoes.map((c, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-[7px] size-1 shrink-0 rounded-full bg-[#947b4e]" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className={cn('mt-10 border-t border-[#e3e6e1] pt-3 text-center text-[10.5px] text-[#8a918c]')}>
        {definicoes?.empresa_nome}
        {definicoes?.empresa_nif && ` · NIF ${definicoes.empresa_nif}`}
        {definicoes?.empresa_contactos && ` · ${definicoes.empresa_contactos}`}
      </footer>
    </motion.article>
  )
}
