# Lições · Plataforma Pilar Campos

## Ficheiros da pasta id-visual com nomes trocados
Os `.png` não eram todos PNG: `FUNDO BRANCO.png` é PDF, `LOGO 2.png` e `FILTRO1.png` são
Thumbs.db do Windows, e os `_Thumbs*.db` são os PNG verdadeiros (logo branco e papel timbrado).
**Regra:** antes de usar assets de cliente, conferir com `file` e não pelo nome.

## Versões novas de bibliotecas
React Router 8, Vite 8, Motion 14 e pdfjs 6 são mais novos que o conhecimento base. A API do RR8
é a da v7; pdfjs 6 usa `page.render({ canvas, viewport })` e destrói pelo `loadingTask`.
**Regra:** conferir `.d.ts` em `node_modules` antes de usar API que pode ter mudado.

## Espaço não separável em código-fonte
Colar `U+00A0` literal no código parte o ESLint (`no-irregular-whitespace`) e engana a leitura.
**Regra:** usar `String.fromCharCode(0xa0)` (ou o escape unicode) e, em regex, `\s`, que já cobre o NBSP.

## Capturas a meio de animação
Capturas logo depois de navegar apanham elementos a meio da entrada (opacidade 0). Antes de dar
um defeito visual como real, medir `getComputedStyle` ou esperar a animação terminar.

## Elemento absoluto dentro de pai sem `relative`
O anel pulsante do passo "em curso" ficou gigante porque o círculo não tinha `relative`.

## Wrangler 4.16x delega Pages para Workers
`wrangler pages project create` agora tenta criar um Worker e falha ("Missing entry-point").
**Regra:** criar o projeto Pages uma vez com `--force`; os comandos seguintes (deploy) já correm
direto no Pages, sem `--force`.

## Tabelas em 1024 px
Com o menu de 244 px, a lista de projetos precisava de rolagem horizontal em tablet.
**Regra:** menu recolhe para trilho de ícones abaixo de 1280 px; juntar colunas de texto
(nome + cliente numa célula de duas linhas) em vez de esconder dados.

## Componente definido dentro de outro componente
`const Linha = (...) => ...` dentro do corpo de um componente cria um tipo novo a cada render:
os campos remontam e o utilizador perde o foco a meio da edição.
**Regra:** componentes de apresentação ao nível do módulo, nunca dentro de outro componente.

## Capturas do Playwright com atraso de pintura
Neste ambiente a captura sai às vezes com o frame anterior (página em branco ou esqueleto)
mesmo com o DOM já pronto. **Regra:** confirmar pelo DOM (`evaluate`) ou repetir a captura
antes de dar um defeito visual como real.

## Servidor local de pré-visualização lento a servir pedaços de código
O primeiro acesso a uma rota lazy demorou segundos no `vite preview` desta máquina (cada pedaço
~650 ms em cascata); com cache, 0,4 s. **Regra:** nunca deixar a página em branco: ecrã de arranque
(`HydrateFallback`) e barra de navegação. **Correção (ronda 2):** "medir com cache" escondeu o problema
real; no site publicado, a 1.ª visita a cada separador ficava ~0,7 s parada e o usuário achou "muito
lento". Medir sempre a 1.ª visita no URL publicado, não só com cache.

## Rotas lazy sem pré-carregamento
Code splitting por ecrã sem pré-carregar faz cada primeira visita esperar pelo código (o React Router
mantém o ecrã antigo até o pedaço chegar: parece que o clique não fez nada).
**Regra:** num sistema interno, depois de entrar, descarregar o código de todos os ecrãs em segundo
plano (`src/app/paginas.ts`, `precarregarPaginas`). E latência simulada do mock curta (40 a 120 ms).

## `layoutId` salta na diagonal quando o conteúdo acima muda de altura
O Motion anima `layoutId` em coordenadas da página: se um aviso some por cima, o indicador do filtro
atravessa o ecrã. **Regra:** indicadores deslizantes medem o item em relação ao grupo e animam um só
eixo (`useIndicador`). Ao filtrar, nada acima da lista pode aparecer, sumir ou mudar de altura:
avisos mudam só o texto (os dois textos no mesmo lugar, altura do maior), botões que surgem têm o
lugar reservado, e `scrollbar-gutter: stable` evita o deslize lateral quando a lista encolhe.
Testar a 1440, 1366, 1280 e 1024 medindo o y da tabela antes e depois.

## Ecrã de definições numa página só
Sete secções empilhadas deram um rolar enorme e a navegação lateral não acompanhava (`sticky` dentro de
um `aside` da altura do próprio menu não prende). **Regra:** uma secção por ecrã com endereço próprio,
navegação `sticky` como filho direto da grelha (`self-start`), e aviso antes de sair com alterações.
