import type { Route } from '../types/route';

export function routeToHash(route: Route): string {
  if (route.name === 'board') {
    const query = route.cardId ? `?card=${encodeURIComponent(route.cardId)}` : '';
    return `#/board/${encodeURIComponent(route.boardId)}${query}`;
  }
  return '#/';
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = clean.split('?');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments[0] === 'board' && segments[1]) {
    const params = new URLSearchParams(queryPart ?? '');
    return {
      name: 'board',
      boardId: decodeURIComponent(segments[1]),
      cardId: params.get('card') ?? undefined,
    };
  }

  return { name: 'home' };
}
