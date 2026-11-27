import simbolo from '@/assets/brand/simbolo-cor.webp'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'

/** Ecrã de arranque enquanto o primeiro ecrã carrega (nunca mostrar a página em branco). */
export function Arranque() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-background" aria-busy="true" aria-label="A preparar a plataforma">
      <div className="flex flex-col items-center gap-5">
        <img src={simbolo} alt="" className="h-16 w-auto animate-pulse [animation-duration:1.6s]" />
        <BarraProgresso atual={0} total={0} className="h-1 w-40" rotulo="A preparar a plataforma" />
        <p className="text-[13px] text-muted-foreground">A preparar a plataforma</p>
      </div>
    </div>
  )
}
