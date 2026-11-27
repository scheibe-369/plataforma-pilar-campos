import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { UploadSimpleIcon } from '@phosphor-icons/react'
import { cn } from '@/shared/lib/cn'
import { formatTamanho } from '@/shared/lib/format'

/** Zona para arrastar ou escolher ficheiros, com validação de formato e tamanho. */
export function ZonaEnvio({
  aceitar,
  extensoes,
  tamanhoMax,
  multiplo = false,
  aoEscolher,
  aoRecusar,
  titulo = 'Arraste os ficheiros para aqui',
  descricao,
  desativado,
  className,
  compacta,
  children,
}: {
  aceitar: string
  extensoes: string[]
  tamanhoMax: number
  multiplo?: boolean
  aoEscolher: (ficheiros: File[]) => void
  aoRecusar?: (motivo: string) => void
  titulo?: string
  descricao?: ReactNode
  desativado?: boolean
  className?: string
  compacta?: boolean
  children?: ReactNode
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [sobre, setSobre] = useState(false)

  function validar(lista: FileList | null) {
    if (!lista?.length) return
    const ok: File[] = []
    for (const f of Array.from(lista)) {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
      if (!extensoes.includes(ext)) {
        aoRecusar?.(`"${f.name}" não é um formato aceite. Use ${extensoes.map((e) => e.toUpperCase()).join(', ')}.`)
        continue
      }
      if (f.size > tamanhoMax) {
        aoRecusar?.(`"${f.name}" tem ${formatTamanho(f.size)}. O máximo é ${formatTamanho(tamanhoMax)}.`)
        continue
      }
      ok.push(f)
    }
    if (ok.length) aoEscolher(multiplo ? ok : ok.slice(0, 1))
  }

  function largar(e: DragEvent) {
    e.preventDefault()
    setSobre(false)
    if (!desativado) validar(e.dataTransfer.files)
  }

  return (
    <motion.div
      onDragOver={(e) => {
        e.preventDefault()
        if (!desativado) setSobre(true)
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={largar}
      animate={{ scale: sobre ? 1.01 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn(
        'relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors duration-200',
        compacta ? 'gap-1.5 px-6 py-6' : 'gap-2 px-8 py-10',
        sobre ? 'border-sage-500 bg-sage-50' : 'border-border bg-muted/30 hover:border-sage-500/50 hover:bg-sage-50/50',
        desativado && 'pointer-events-none opacity-60',
        className,
      )}
    >
      <motion.div
        animate={{ y: sobre ? -4 : 0 }}
        className={cn('grid place-items-center rounded-xl bg-card text-sage-700 shadow-soft', compacta ? 'size-10' : 'size-12')}
      >
        <UploadSimpleIcon className={compacta ? 'size-5' : 'size-6'} />
      </motion.div>
      <p className="font-display text-[15px] font-semibold text-foreground">{titulo}</p>
      {descricao && <p className="text-[13px] text-muted-foreground">{descricao}</p>}
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="mt-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        ou escolher {multiplo ? 'ficheiros' : 'ficheiro'}
      </button>
      {children}
      <input
        ref={ref}
        type="file"
        accept={aceitar}
        multiple={multiplo}
        className="hidden"
        onChange={(e) => {
          validar(e.target.files)
          e.target.value = ''
        }}
      />
    </motion.div>
  )
}
