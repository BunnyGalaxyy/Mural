import type { AppData, Board, BoardSort, Card, Workspace } from '../types';
import { normalizeSidebarOrder } from '../utils/sidebarTree';
import { demoImageGarden, demoImageSand, demoImageSea } from './demoImages';

export const WORKSPACE_COLORS = ['#6f9bf5', '#e5a184', '#6fcf97', '#b39df5', '#e6c36a', '#71cfd4'];

const daysAgo = (days: number): string => new Date(Date.now() - days * 86_400_000).toISOString();

interface CardSeed {
  id: string;
  x: number;
  y: number;
  width: number;
  height?: number | null;
  updatedAt: string;
}

const base = ({ id, x, y, width, height = null, updatedAt }: CardSeed) => ({
  id,
  x,
  y,
  width,
  height,
  createdAt: updatedAt,
  updatedAt,
});

function auroraCards(): Card[] {
  const t = daysAgo(0.2);
  return [
    {
      ...base({ id: 'card_aurora_heading', x: 56, y: 32, width: 420, updatedAt: t }),
      type: 'heading',
      text: 'Projeto Aurora',
    },
    {
      ...base({ id: 'card_aurora_note', x: 56, y: 122, width: 332, updatedAt: t }),
      type: 'note',
      title: 'Sobre o projeto',
      text: 'Um novo sistema de identidade para o Aurora: calmo, preciso e feito para durar. O lançamento acontece no próximo trimestre.',
    },
    {
      ...base({ id: 'card_aurora_list', x: 56, y: 396, width: 332, updatedAt: t }),
      type: 'list',
      title: 'Tarefas desta semana',
      items: [
        { id: 'li_aurora_1', text: 'Definir a paleta principal', done: true },
        { id: 'li_aurora_2', text: 'Revisar a tipografia', done: true },
        { id: 'li_aurora_3', text: 'Fechar a apresentação', done: false },
        { id: 'li_aurora_4', text: 'Enviar para revisão', done: false },
      ],
    },
    {
      ...base({ id: 'card_aurora_img1', x: 430, y: 32, width: 444, height: 300, updatedAt: t }),
      type: 'image',
      src: demoImageSand,
      alt: 'Composição abstrata em tons de areia com formas orgânicas',
    },
    {
      ...base({ id: 'card_aurora_img2', x: 430, y: 356, width: 212, height: 174, updatedAt: t }),
      type: 'image',
      src: demoImageSea,
      alt: 'Estudo de cor em tons de azul acinzentado',
    },
    {
      ...base({ id: 'card_aurora_img3', x: 662, y: 356, width: 212, height: 174, updatedAt: t }),
      type: 'image',
      src: demoImageGarden,
      alt: 'Composição botânica em verde oliva',
    },
    {
      ...base({ id: 'card_aurora_link', x: 912, y: 32, width: 300, updatedAt: t }),
      type: 'link',
      title: 'Arquivo de referências',
      url: 'https://www.are.na',
      description: 'Coleções visuais para guiar a direção de arte do projeto.',
    },
    {
      ...base({ id: 'card_aurora_board1', x: 912, y: 208, width: 300, height: 216, updatedAt: t }),
      type: 'board',
      boardId: 'board_moodboard',
    },
    {
      ...base({ id: 'card_aurora_board2', x: 912, y: 452, width: 300, height: 216, updatedAt: t }),
      type: 'board',
      boardId: 'board_research',
    },
    {
      ...base({ id: 'card_aurora_brainstorm', x: 912, y: 700, width: 300, updatedAt: t }),
      type: 'note',
      title: 'Brainstorm',
      text: 'Textura de papel, tipografia editorial, azul profundo e gestos generosos.',
    },
  ];
}

function moodboardCards(): Card[] {
  const t = daysAgo(1);
  return [
    {
      ...base({ id: 'card_mood_heading', x: 64, y: 32, width: 420, updatedAt: t }),
      type: 'heading',
      text: 'Direção de arte',
    },
    {
      ...base({ id: 'card_mood_img1', x: 64, y: 132, width: 376, height: 280, updatedAt: t }),
      type: 'image',
      src: demoImageSand,
      alt: 'Composição abstrata em tons de areia',
    },
    {
      ...base({ id: 'card_mood_img2', x: 464, y: 132, width: 280, height: 280, updatedAt: t }),
      type: 'image',
      src: demoImageSea,
      alt: 'Estudo de cor em tons de azul',
    },
    {
      ...base({ id: 'card_mood_img3', x: 768, y: 132, width: 300, height: 280, updatedAt: t }),
      type: 'image',
      src: demoImageGarden,
      alt: 'Composição botânica em verde oliva',
    },
    {
      ...base({ id: 'card_mood_note1', x: 64, y: 440, width: 320, updatedAt: t }),
      type: 'note',
      title: 'Paleta',
      text: 'Areia, azul profundo e verde oliva. Sempre com muito respiro entre os elementos.',
    },
    {
      ...base({ id: 'card_mood_note2', x: 408, y: 440, width: 320, updatedAt: t }),
      type: 'note',
      title: 'Sensações',
      text: 'Sereno, tátil, editorial. Menos efeitos, mais textura e composição.',
    },
    {
      ...base({ id: 'card_mood_list', x: 752, y: 440, width: 316, updatedAt: t }),
      type: 'list',
      title: 'Próximos passos',
      items: [
        { id: 'li_mood_1', text: 'Selecionar três imagens finais', done: true },
        { id: 'li_mood_2', text: 'Montar painel de cores', done: false },
        { id: 'li_mood_3', text: 'Compartilhar com o time', done: false },
      ],
    },
  ];
}

function researchCards(): Card[] {
  const t = daysAgo(3);
  return [
    {
      ...base({ id: 'card_research_heading', x: 64, y: 32, width: 460, updatedAt: t }),
      type: 'heading',
      text: 'Pesquisa de referências',
    },
    {
      ...base({ id: 'card_research_note', x: 64, y: 132, width: 340, updatedAt: t }),
      type: 'note',
      title: 'Pergunta central',
      text: 'Como traduzir solidez e cuidado artesanal em uma identidade digital contemporânea?',
    },
    {
      ...base({ id: 'card_research_list', x: 64, y: 328, width: 340, updatedAt: t }),
      type: 'list',
      title: 'Fontes para explorar',
      items: [
        { id: 'li_research_1', text: 'Arquivos de identidade visual', done: true },
        { id: 'li_research_2', text: 'Catálogos de tipografia', done: false },
        { id: 'li_research_3', text: 'Entrevistas com designers', done: false },
      ],
    },
    {
      ...base({ id: 'card_research_link1', x: 440, y: 132, width: 320, updatedAt: t }),
      type: 'link',
      title: 'Are.na — canais de referência',
      url: 'https://www.are.na',
      description: 'Canais colaborativos de imagens e ideias.',
    },
    {
      ...base({ id: 'card_research_link2', x: 440, y: 292, width: 320, updatedAt: t }),
      type: 'link',
      title: 'Fonts In Use',
      url: 'https://fontsinuse.com',
      description: 'Tipografia aplicada em projetos reais.',
    },
    {
      ...base({ id: 'card_research_link3', x: 440, y: 452, width: 320, updatedAt: t }),
      type: 'link',
      title: 'Typewolf',
      url: 'https://www.typewolf.com',
      description: 'Combinações tipográficas e tendências.',
    },
    {
      ...base({ id: 'card_research_note2', x: 800, y: 132, width: 300, updatedAt: t }),
      type: 'note',
      title: 'Anotações',
      text: 'Evitar clichês de tecnologia. Buscar referências em arquitetura, papelaria e fotografia analógica.',
    },
  ];
}

function siteCards(): Card[] {
  const t = daysAgo(5);
  return [
    {
      ...base({ id: 'card_site_heading', x: 64, y: 32, width: 460, updatedAt: t }),
      type: 'heading',
      text: 'Lançamento do site',
    },
    {
      ...base({ id: 'card_site_list', x: 64, y: 132, width: 340, updatedAt: t }),
      type: 'list',
      title: 'Checklist de lançamento',
      items: [
        { id: 'li_site_1', text: 'Revisar textos finais', done: true },
        { id: 'li_site_2', text: 'Testar em telas pequenas', done: false },
        { id: 'li_site_3', text: 'Configurar domínio', done: false },
        { id: 'li_site_4', text: 'Publicar e divulgar', done: false },
      ],
    },
    {
      ...base({ id: 'card_site_note', x: 436, y: 132, width: 340, updatedAt: t }),
      type: 'note',
      title: 'Mensagem principal',
      text: 'Um site direto ao ponto: quem somos, o que fazemos e como entrar em contato.',
    },
    {
      ...base({ id: 'card_site_link', x: 436, y: 328, width: 340, updatedAt: t }),
      type: 'link',
      title: 'Painel de deploy',
      url: 'https://vercel.com',
      description: 'Acompanhar o ambiente de produção.',
    },
  ];
}

function makeBoard(board: Omit<Board, 'cards'> & { cards: Card[] }): Board {
  return board;
}

function seedWorkspaces(): Workspace[] {
  return [
    { id: 'ws_studio', name: 'Estúdio criativo', color: '#6f9bf5', createdAt: daysAgo(120) },
    { id: 'ws_personal', name: 'Pessoal', color: '#e5a184', createdAt: daysAgo(90) },
  ];
}

export function createSeedData(): AppData {
  const data: AppData = {
    version: 1,
    workspaces: seedWorkspaces(),
    folders: [
      { id: 'folder_projects', workspaceId: 'ws_studio', name: 'Projetos' },
      { id: 'folder_refs', workspaceId: 'ws_studio', name: 'Referências' },
    ],
    boards: [
      makeBoard({
        id: 'board_aurora',
        workspaceId: 'ws_studio',
        folderId: 'folder_projects',
        title: 'Projeto Aurora',
        description: 'Identidade visual e lançamento do novo produto.',
        accent: '#b39df5',
        cover: '',
        favorite: true,
        createdAt: daysAgo(21),
        updatedAt: daysAgo(0.2),
        cards: auroraCards(),
      }),
      makeBoard({
        id: 'board_moodboard',
        workspaceId: 'ws_studio',
        folderId: 'folder_refs',
        title: 'Moodboard',
        description: 'Atmosferas e texturas para a direção de arte.',
        accent: '#e5a184',
        cover: '',
        favorite: false,
        createdAt: daysAgo(18),
        updatedAt: daysAgo(1),
        cards: moodboardCards(),
      }),
      makeBoard({
        id: 'board_research',
        workspaceId: 'ws_studio',
        folderId: 'folder_refs',
        title: 'Pesquisa',
        description: 'Referências, fontes e perguntas em aberto.',
        accent: '#6f9bf5',
        cover: '',
        favorite: false,
        createdAt: daysAgo(16),
        updatedAt: daysAgo(3),
        cards: researchCards(),
      }),
      makeBoard({
        id: 'board_empty',
        workspaceId: 'ws_studio',
        folderId: null,
        title: 'Ideias soltas',
        description: 'Um espaço em branco para pensar sem compromisso.',
        accent: '#8b93a7',
        cover: '',
        favorite: false,
        createdAt: daysAgo(2),
        updatedAt: daysAgo(0.5),
        cards: [],
      }),
      makeBoard({
        id: 'board_site',
        workspaceId: 'ws_personal',
        folderId: null,
        title: 'Lançamento do site',
        description: 'Planejamento pessoal do novo site.',
        accent: '#6fcf97',
        cover: '',
        favorite: false,
        createdAt: daysAgo(12),
        updatedAt: daysAgo(5),
        cards: siteCards(),
      }),
    ],
    settings: {
      boardSort: 'updated' satisfies BoardSort,
      view: 'grid',
      lastWorkspaceId: 'ws_studio',
      profileName: '',
      profileImage: '',
    },
  };

  const ordered = normalizeSidebarOrder(data.boards, data.folders);
  return { ...data, boards: ordered.boards, folders: ordered.folders };
}
