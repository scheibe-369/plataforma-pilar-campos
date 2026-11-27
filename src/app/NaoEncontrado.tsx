import { CompassIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Vazio } from '@/shared/ui/Estados'

export function NaoEncontrado() {
  return (
    <Vazio
      icone={<CompassIcon />}
      titulo="Página não encontrada"
      descricao="O endereço não existe ou o registo foi eliminado."
      acoes={
        <Button asChild>
          <Link to="/projetos">Ir para projetos</Link>
        </Button>
      }
    />
  )
}

export function ErroRota() {
  return (
    <div className="grid min-h-[100dvh] place-items-center px-6">
      <Vazio
        icone={<CompassIcon />}
        titulo="Algo correu mal ao abrir esta página"
        descricao="Recarregue a página. Se o problema continuar, contacte a equipa técnica."
        acoes={<Button onClick={() => location.reload()}>Recarregar</Button>}
      />
    </div>
  )
}
