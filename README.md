# Mural — espaço visual de ideias

Aplicação web inspirada no Milanote para organizar ideias em quadros visuais. Foi construída com **React + TypeScript + Vite**, tema escuro em grafite, barra lateral de navegação, quadros em mosaico e um canvas livre com cartões de nota, lista, título, link, imagem, bloco de cor e quadro aninhado.

## Como executar

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

Abra o endereço exibido pelo Vite (por padrão `http://localhost:5173`).

Outros comandos:

```bash
npm run typecheck   # verifica os tipos TypeScript
npm test            # executa os testes do Vitest
npm run build       # gera a versão de produção em dist/
npm run preview     # serve a versão de produção localmente
npm run electron    # abre a versão desktop (Electron)
npm run electron:build            # gera o .exe portátil em release/
npm run electron:build:installer  # gera um instalador .exe em release/
```

Os dados do espaço (quadros, cartões, pastas e configurações) são salvos automaticamente no `localStorage`. Fotos, capas e a foto de perfil ficam no **IndexedDB**, guardadas como Blobs e referenciadas por um identificador curto — assim o `localStorage` permanece leve mesmo com muitas imagens. Para voltar ao conteúdo de demonstração, use **Reiniciar dados locais** na barra lateral.

### Primeira execução

Na primeira vez que o app abre, ele mostra uma tela de boas-vindas com duas opções:

- **Começar do zero** — um espaço limpo, sem quadros de exemplo.
- **Explorar uma demonstração** — quadros prontos para conhecer os recursos.

A escolha fica salva e não aparece novamente nas próximas aberturas. No canto superior direito, o avatar abre o **menu do perfil**, onde é possível adicionar uma foto e definir um nome de exibição local.

## Versão desktop (Windows)

O app também pode rodar como um executável Windows usando **Electron**.

```bash
npm install
npm run electron:build
```

O arquivo gerado fica em:

```text
release/Mural-1.1.0.exe
```

Esse é um **executável portátil**: basta dar dois cliques, sem instalar. Ele pode ser copiado para outra pasta, pendrive ou Área de Trabalho. Na primeira execução, o Windows pode exibir o aviso do SmartScreen por não haver assinatura digital — use **Mais informações → Executar assim mesmo**.

Para gerar um instalador tradicional (com atalho no menu Iniciar e opção de desinstalar):

```bash
npm run electron:build:installer
```

O instalador fica em `release/Mural-Setup-1.1.0.exe`.

Observações:

- O executável tem cerca de 108 MB porque inclui o Chromium do Electron.
- Na versão desktop, os dados ficam em `%APPDATA%\Mural`, separados do navegador. Isso inclui o `localStorage` e o IndexedDB das imagens.
- A versão desktop usa um protocolo interno estável (`mural://app`), então os dados continuam salvos mesmo com o executável portátil sendo extraído para uma pasta temporária diferente a cada execução.
- Para testar a versão desktop sem gerar o executável, use `npm run electron`.


## Funcionalidades

### Organização
- Espaços de trabalho com troca rápida e criação de novos espaços.
- Pastas por espaço de trabalho, com criação inline, renomeação e exclusão pelo menu da pasta. Ao excluir, os quadros dentro dela vão para a raiz, com opção de **Desfazer**.
- Barra lateral personalizável: arraste quadros e pastas para reordenar, mova quadros para dentro ou para fora de pastas e use a área **Mover para a raiz** durante o arraste.
- Menu **⋯** em cada quadro da barra lateral para abrir, favoritar, renomear, duplicar, exportar em JSON ou excluir.
- Quadros com capa gerada a partir dos cartões ou com foto/GIF personalizado, descrição e cor de destaque.
- Favoritos, ordenação por atualização/nome/criação e visualização em grade ou lista.
- Criação, renomeação, duplicação, exportação em JSON e exclusão de quadros (com confirmação).

### Quadro e cartões
- Canvas livre com arraste, redimensionamento, pan e zoom (inclusive `Ctrl`/`⌘` + scroll).
- Seleção múltipla: segure `Shift` e clique nos cartões para adicionar ou remover itens da seleção; arraste qualquer um deles para mover o grupo inteiro sem perder o espaçamento.
- Cartões:
  - **Nota:** título e texto com edição inline. Título e corpo aceitam **negrito**, *itálico* e troca de fonte no trecho selecionado.
  - **Lista:** adicionar, concluir, editar, remover e reordenar itens (por arraste ou botões).
  - **Título:** tipografia editorial para seções do quadro, com **negrito**, *itálico* e fonte por trecho selecionado.
  - **Link:** validação de endereço e atalho para abrir em nova aba.
  - **Imagem:** upload local, arrastar e soltar, colar da área de transferência com `Ctrl`/`⌘ + V`, substituição e tratamento de falha de carregamento. A barra do cartão alterna entre cantos arredondados e retos. PNG, WEBP e GIF com transparência mantêm o fundo transparente no quadro, sem fundo branco. A alça circular no canto gira a imagem em qualquer ângulo (com `Shift`, em passos de 15°); o menu de rotação oferece 0°, 90°, 180° e 270°, e as setas no botão de rotação ajustam 1° por vez (ou 15° com `Shift`).
  - **Cor:** bloco de cor com seletor nativo, paleta de sugestões e nome opcional.
  - **Quadro aninhado:** abre outro quadro e mostra a capa (foto/GIF ou prévia gerada) com o nome abaixo. Ao excluir o cartão, o quadro também sai da barra lateral (com **Desfazer**), a menos que outro cartão ainda o referencie.
- Duplicação e exclusão de cartões, com possibilidade de desfazer a exclusão pela notificação. Com vários cartões selecionados, a exclusão e o desfazer tratam o grupo de uma vez.
- Histórico global de alterações: `Ctrl`/`⌘ + Z` desfaz e `Ctrl`/`⌘ + Shift + Z` (ou `Ctrl + Y`) refaz a última ação em quadros, cartões, pastas e configurações; a pilha guarda as 80 alterações mais recentes. Dentro de campos de texto, `Ctrl`/`⌘ + Z` mantém o desfazer nativo da edição.
- Posicionamento automático de novos cartões para evitar sobreposição.
- Modo de visualização em tela cheia.
- Exportação de quadro em JSON e cópia do link direto.

### Busca e utilidades
- Busca global (`Ctrl`/`⌘ + K`) em títulos, descrições, notas, listas, links, imagens e cores.
- Atalhos de teclado para navegação, criação, seleção, movimentação, redimensionamento e duplicação.
- Notificações discretas para salvar, erros, uploads e ações destrutivas.
- Estados vazios orientados para a próxima ação.
- Recuperação de dados corrompidos: o app mostra um aviso e carrega a demonstração em vez de quebrar.
- Imagens antigas salvas como data URL são migradas automaticamente para o IndexedDB ao abrir o app.
- Limpeza automática de imagens órfãs após excluir cartões ou quadros, com janela de tolerância para o **Desfazer**.
- Tratamento de falta de espaço com mensagem clara; se o IndexedDB não estiver disponível, a imagem usa data URL como fallback.

### Acessibilidade
- Estrutura semântica com marcos, cabeçalhos e região de navegação.
- Skip link para o conteúdo principal.
- Todos os botões de ícone possuem `aria-label`; controles de estado usam `aria-pressed`/`aria-checked`.
- Navegação por teclado no canvas, listas, menus e diálogos.
- Diálogos com foco inicial, ciclo de foco e fechamento por `Esc`.
- Foco visível, contraste alto e respeito a `prefers-reduced-motion`.
- Inputs de imagem possuem alternativa textual e mensagens de erro anunciadas.

## Atalhos principais

| Atalho | Ação |
| --- | --- |
| `Ctrl`/`⌘ + K` | Abrir busca |
| `Ctrl`/`⌘ + B` | Alternar barra lateral |
| `N` | Nova nota no quadro |
| `L` | Nova lista |
| `T` | Novo título |
| `K` | Novo link |
| `I` | Adicionar imagem |
| `Ctrl`/`⌘ + V` | Colar imagem copiada como cartão (ou no cartão de imagem vazio selecionado) |
| `Ctrl`/`⌘ + Z` | Desfazer a última alteração |
| `Ctrl`/`⌘ + Shift + Z` ou `Ctrl + Y` | Refazer a alteração desfeita |
| `B` | Criar quadro aninhado |
| `C` | Novo bloco de cor |
| `F` | Modo de visualização |
| Setas | Mover o cartão ou o grupo selecionado |
| `Shift` + setas | Mover em passos maiores |
| `Shift` + clique | Adicionar ou remover cartão da seleção |
| `Alt` + setas | Redimensionar o cartão |
| `Ctrl`/`⌘ + D` | Duplicar o cartão selecionado |
| `Ctrl`/`⌘ + B` | Negrito no texto em edição |
| `Ctrl`/`⌘ + I` | Itálico no texto em edição |
| `Delete`/`Backspace` | Excluir os cartões selecionados |
| `Enter` | Abrir quadro/link selecionado |
| `?` | Abrir a lista de atalhos |
| `Esc` | Fechar diálogo ou limpar seleção |

## Arquitetura

```text
electron/        # Processo principal do Electron e protocolo local mural://
src/
├── components/
│   ├── board/      # Canvas, cartões, cabeçalho e diálogo de configurações do quadro
│   ├── home/       # Início, mosaico, miniaturas e diálogos de criações
│   ├── layout/     # Sidebar, TopBar, busca e atalhos
│   ├── ui/         # Button, Modal, Menu, EmptyState etc.
│   └── icons.tsx   # Ícones SVG e mapa de ícones por tipo de cartão
├── data/
│   ├── seed.ts         # Dados de demonstração
│   ├── repository.ts   # Interface BoardRepository + localStorage/memória
│   ├── imageStore.ts   # Imagens em IndexedDB, migração, cache e limpeza
│   ├── boardFactory.ts # Criação e duplicação de quadros
│   └── cardFactory.ts  # Criação e clonagem de cartões
├── hooks/          # Hash routing, media query e upload de capa
├── state/          # Reducer, provider com autosave e notificações
├── styles/         # Tokens, UI, layout, views e canvas
├── utils/          # Imagem, clipboard, layout, datas, texto e rotas
├── App.tsx
├── main.tsx
└── types.ts
```

### Camada de dados

`BoardRepository` define `load()`, `save()` e `reset()` assíncronos. A implementação atual é `LocalStorageRepository`; `MemoryRepository` existe para testes e como fallback. Para usar uma API futura, basta implementar a mesma interface e injetar o repositório em `AppProvider` — o restante da aplicação não depende do `localStorage`.

O estado é centralizado em um reducer tipado com histórico de desfazer/refazer (`src/state/history.ts`); ações compostas usam `batch` para contar como um único passo. O `AppProvider` carrega os dados, faz autosave com debounce de 650 ms e expõe status de salvamento, erro, tentativa novamente, `undo`/`redo` e `canUndo`/`canRedo`.

#### Imagens no IndexedDB

O `localStorage` tem cota pequena e não serve para fotos. Por isso, o armazenamento é dividido em duas camadas:

- **`localStorage` (`mural.workspace.v1`):** estrutura do espaço. Onde havia uma imagem, fica uma referência curta `mural-image:<id>`.
- **IndexedDB (`mural.images.v1`):** os Blobs das imagens (cartões, capas e foto de perfil), com metadados de criação/tamanho em um store separado para permitir limpeza barata.

Os ids são derivados do conteúdo (SHA-256), então a mesma imagem não é duplicada e a migração pode rodar mais de uma vez sem efeitos colaterais. Ao abrir o app, `migrateInlineImages()` converte data URLs de versões anteriores em referências, `hydrateImageUrls()` cria as URLs de objeto usadas pelos componentes e o autosave passa a gravar apenas as referências. Na exportação em JSON, `inlineBoardImages()` converte as referências de volta em data URLs para o arquivo continuar autocontido.

Os Blobs só são apagados quando nenhum quadro, cartão ou perfil os referencia — e apenas depois de 5 minutos, para que o **Desfazer** continue funcionando. Se o IndexedDB não estiver disponível, o app mantém o comportamento antigo com data URLs.

### Fontes opcionais

Notas e títulos têm um seletor de fonte na barra do cartão. A fonte é aplicada ao **trecho selecionado**, como negrito e itálico; sem seleção, vale para o campo inteiro (título ou corpo). A marcação fica no próprio rich text (`<span data-font="...">`), então cada trecho pode ter uma fonte diferente, e o conteúdo é copiado ao duplicar. Sem marcação, a nota usa Inter e o título usa Tiempos.

Além das fontes da interface, o app inclui **Agrave Pro** (variável), **Latent Sans CZ**, **Liaison Grotesk**, **Yuyu**, **Chomage** e seis variantes de **Retro Pixel** (Arcade, Cute Mono, Cute Prop, Petty 5H, Petty 5x5 e Thick). Agrave Pro, Latent Sans CZ, Liaison Grotesk, Yuyu e Retro Pixel usam licença SIL OFL; Chomage usa a licença gratuita da Khurasan Studio para uso pessoal e comercial. Os textos estão em `public/fonts/licenses/` e os arquivos em `public/fonts/`. Os `@font-face` e os atalhos `--font-*` ficam em `src/styles/tokens.css`; a lista exibida no menu fica em `src/data/cardFonts.ts`.

Liaison Grotesk não tem todos os sinais de pontuação (por exemplo, travessão e parênteses) e Chomage não tem travessão nem grau; nesses caracteres o navegador usa a fonte de fallback (Inter). Todas as três novas fontes cobrem os acentos do português.

### Por que não usar uma biblioteca de drag-and-drop?

O canvas e as listas têm necessidades diferentes:

- No canvas, foi usado **Pointer Events** nativo. Ele permite calcular a posição em coordenadas do quadro considerando o zoom, capturar o ponteiro, cancelar interações e atualizar o reducer apenas ao soltar — sem dependências extras.
- Nas listas e na barra lateral, foi usado o **HTML5 Drag and Drop** nativo, adequado para reordenar itens simples com `dataTransfer`.

Evitar uma biblioteca reduz o bundle e o número de abstrações em um domínio em que os eventos são poucos e bem definidos. O README documenta essa escolha; se o projeto crescer para múltiplos tipos de arraste complexos, `dnd-kit` seria uma evolução natural.

## Testes

Os testes automatizados cobrem lógica de domínio, não a interface:

- reordenação, conclusão e remoção de itens de lista;
- reordenação de quadros e pastas na barra lateral, incluindo mover para dentro/fora de pastas;
- remoção de referências a quadros aninhados excluídos;
- proteção da identidade do quadro ao aplicar patches;
- criação e duplicação de quadros/cartões com novos IDs, incluindo capa, posição na barra lateral, blocos de cor, cantos de imagem e fonte padrão de notas/títulos;
- remoção em cascata de quadros aninhados sem apagar quadros ainda referenciados;
- migração de imagens e capas para o IndexedDB, deduplicação, coleta de referências e limpeza de órfãs;
- posicionamento livre de cartões;
- alternância da seleção múltipla com Shift e movimento de vários cartões em um único passo, com limites do quadro;
- normalização de ângulos e persistência da rotação de imagens;
- histórico de desfazer/refazer, limites da pilha e ações em lote;
- parsing e serialização de rotas;
- integridade dos dados de demonstração e do espaço vazio.

```bash
npm test
```

### Verificação manual sugerida

1. Crie um quadro, renomeie-o, altere a cor e recarregue a página.
2. Adicione uma nota, edite o texto, selecione apenas uma palavra e troque a fonte pela barra do cartão; confirme que o restante do texto mantém a fonte, arraste, redimensione e recarregue.
3. Segure `Shift`, clique em dois ou três cartões, arraste um deles e confirme que o grupo se move junto; use as setas, exclua o grupo e teste **Desfazer** e `Ctrl`/`⌘ + Z`; refaça com `Ctrl`/`⌘ + Shift + Z` ou `Ctrl + Y`.
4. Crie uma lista, adicione itens, conclua um item, reordene por arraste e pelos botões.
5. Envie uma imagem PNG/JPG, substitua-a e tente um arquivo `.txt` para ver o erro. Copie uma imagem (print da tela ou imagem do navegador) e pressione `Ctrl`/`⌘ + V` no quadro. Gire a imagem pela alça circular, teste `Shift` para passos de 15°, use o menu de rotação e recarregue para confirmar o ângulo salvo.
6. Crie um quadro aninhado, adicione uma foto/GIF como capa pelo cartão e abra-o; exclua o quadro pai/aninhado para validar referências.
7. Adicione um bloco de cor, troque a cor pelo seletor e pela paleta, dê um nome e recarregue.
8. Pesquise por um cartão em `Ctrl`/`⌘ + K` e abra o resultado.
9. Teste favoritos, ordenação, grade/lista e sidebar recolhida.
10. Use `Tab` para percorrer a interface e confirme foco visível; abra diálogos e teste `Esc` e ciclo de foco.
11. Exclua um cartão e use **Desfazer** na notificação.
12. Abra o avatar no canto superior direito, adicione uma foto de perfil, edite o nome e confirme que ambos persistem.
13. Use **Reiniciar dados locais** para restaurar a demonstração ou esvaziar o espaço.

## Limitações conhecidas

- Persistência local por navegador; não há sincronização entre dispositivos nem autenticação.
- Sem importação de JSON (a exportação já existe) e sem edição colaborativa.
- Imagens ficam no IndexedDB e são reduzidas antes de salvar (até 1400 px de lado maior); GIFs animados têm limite de 1,5 MB.
- Títulos e corpo de notas aceitam negrito, itálico e fontes por trecho, sem markdown ou listas dentro das notas.
- As fontes Retro Pixel cobrem apenas o latim básico; letras acentuadas caem no fallback monoespaçado do sistema.
- O modo de apresentação depende de `requestFullscreen`, que pode ser bloqueado pelo navegador; nesse caso o canvas expande mesmo assim.
- A interface está em português do Brasil, sem seletor de idioma.

## Créditos

- Tipografia local: Inter, Tiempos e Roboto Mono para a interface, além de Agrave Pro, Latent Sans CZ, Liaison Grotesk, Yuyu, Chomage e Retro Pixel como opções de rich text (arquivos em `public/fonts`, licenças em `public/fonts/licenses`).
- O snapshot original usado como referência visual foi preservado em `reference/`.
