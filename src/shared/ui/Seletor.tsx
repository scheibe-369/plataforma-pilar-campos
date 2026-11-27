import { useState, type ReactNode } from 'react'
import { CaretUpDownIcon, CheckIcon, CircleNotchIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/shared/lib/cn'

export interface ItemSeletor {
  valor: string
  rotulo: string
  detalhe?: ReactNode
  /** Texto adicional usado na pesquisa (código, etc.). */
  pesquisa?: string
}

/**
 * Escolha com pesquisa (artigos, composições, fornecedores, capítulos).
 * Com `aoPesquisar`, a pesquisa é feita fora (no servidor); sem ela, filtra localmente.
 */
export function Seletor({
  itens,
  valor,
  aoMudar,
  placeholder = 'Escolher',
  placeholderPesquisa = 'Pesquisar',
  vazio = 'Sem resultados.',
  aoPesquisar,
  aCarregar,
  className,
  rotulo,
  desativado,
  largura = 380,
  gatilho,
}: {
  itens: ItemSeletor[]
  valor: string | null
  aoMudar: (v: string, item: ItemSeletor) => void
  placeholder?: string
  placeholderPesquisa?: string
  vazio?: string
  aoPesquisar?: (termo: string) => void
  aCarregar?: boolean
  className?: string
  rotulo: string
  desativado?: boolean
  largura?: number
  gatilho?: ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  const atual = itens.find((i) => i.valor === valor)
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild disabled={desativado}>
        {gatilho ?? (
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={aberto}
            aria-label={rotulo}
            className={cn('w-full justify-between font-normal hover:translate-y-0', !atual && 'text-muted-foreground', className)}
          >
            <span className="truncate">{atual?.rotulo ?? placeholder}</span>
            <CaretUpDownIcon className="opacity-50" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="p-0" style={{ width: largura }} align="start">
        <Command shouldFilter={!aoPesquisar}>
          <CommandInput placeholder={placeholderPesquisa} onValueChange={aoPesquisar} />
          <CommandList className="scrollbar-thin max-h-72">
            {aCarregar ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <CircleNotchIcon className="size-4 animate-spin" /> A pesquisar
              </div>
            ) : (
              <CommandEmpty>{vazio}</CommandEmpty>
            )}
            <CommandGroup>
              {itens.map((i) => (
                <CommandItem
                  key={i.valor}
                  value={`${i.rotulo} ${i.pesquisa ?? ''} ${i.valor}`}
                  onSelect={() => {
                    aoMudar(i.valor, i)
                    setAberto(false)
                  }}
                  className="items-start gap-2 py-2"
                >
                  <CheckIcon className={cn('mt-0.5 size-4 shrink-0 text-sage-700', valor === i.valor ? 'opacity-100' : 'opacity-0')} />
                  <div className="min-w-0">
                    <div className="truncate text-sm">{i.rotulo}</div>
                    {i.detalhe && <div className="truncate text-xs text-muted-foreground">{i.detalhe}</div>}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
