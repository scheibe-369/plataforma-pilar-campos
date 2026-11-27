import { motion } from 'motion/react'
import curva from '@/assets/brand/curva.svg'
import logoBranco from '@/assets/brand/logo-branco.webp'
import { EASE_OUT } from '@/shared/ui/motion'

/** Painel de marca das telas de acesso: grafite, logótipo branco e a curva bronze do papel timbrado. */
export function PainelMarca() {
  return (
    <aside className="relative hidden min-h-[100dvh] flex-col justify-between overflow-hidden bg-graphite px-14 py-12 text-white lg:flex">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_100%_0%,rgba(148,123,78,0.22),transparent_55%),radial-gradient(90%_70%_at_0%_100%,rgba(110,143,115,0.18),transparent_60%)]" />
      {/* A curva contorna o logótipo, como no papel timbrado da marca. */}
      <motion.img
        aria-hidden
        src={curva}
        alt=""
        initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
        animate={{ opacity: 0.95, clipPath: 'inset(0 0% 0 0)' }}
        transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.15 }}
        className="pointer-events-none absolute top-0 left-0 w-[min(560px,78%)] select-none"
      />
      <motion.img
        src={logoBranco}
        alt="Pilar Campos, Engenharia e Construção"
        width={558}
        height={297}
        fetchPriority="high"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
        className="relative w-[220px]"
      />
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 }}
        className="relative max-w-md"
      >
        <h2 className="font-display text-[34px] leading-[1.15] font-semibold tracking-tight">
          Da planta à proposta, com os números certos.
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-white/70">
          Quantificação, orçamentação, cronograma e compras da Pilar Campos num só lugar.
        </p>
      </motion.div>
      <p className="relative text-xs text-white/45">Plataforma interna · Luanda</p>
    </aside>
  )
}
