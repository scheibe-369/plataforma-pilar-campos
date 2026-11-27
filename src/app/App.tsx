import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SessaoProvider } from '@/modules/auth'
import { backend } from '@/shared/api'
import { ligarRealtime } from '@/shared/api/realtime'
import { ErroBackend } from '@/shared/api/contract'
import { router } from './router'

function criarQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 20_000,
        refetchOnWindowFocus: false,
        retry: (n, e) => !(e instanceof ErroBackend) && n < 1,
      },
      mutations: { retry: false },
    },
  })
}

export function App() {
  const [qc] = useState(criarQueryClient)
  useEffect(() => ligarRealtime(backend, qc), [qc])

  return (
    <QueryClientProvider client={qc}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={250}>
          <SessaoProvider>
            <RouterProvider router={router} />
          </SessaoProvider>
          <Toaster
            position="bottom-right"
            gap={10}
            toastOptions={{
              classNames: {
                toast: '!rounded-xl !border !border-border !bg-card !text-foreground !shadow-pop !font-sans',
                description: '!text-muted-foreground',
                success: '[&_[data-icon]]:!text-ok',
                error: '[&_[data-icon]]:!text-danger',
                warning: '[&_[data-icon]]:!text-warn',
                actionButton: '!bg-primary !text-primary-foreground !rounded-md',
              },
            }}
          />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  )
}
