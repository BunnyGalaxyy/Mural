import type { AppData, Board } from '../types';

interface DeletingCard {
  boardId: string;
  cardId: string;
}

/**
 * Finds the nested boards that would become unreachable when `rootBoardId` is
 * removed. A board is kept when another board card (outside the removal) still
 * points to it, so shared/duplicated nested cards keep working.
 *
 * The card that is being deleted is ignored during the reference check: its
 * board would otherwise always look referenced.
 */
export function planNestedBoardRemoval(
  data: AppData,
  rootBoardId: string,
  deletingCard?: DeletingCard,
): Board[] {
  const removed = new Set<string>();
  const result: Board[] = [];

  const isStillReferenced = (boardId: string) =>
    data.boards.some((board) => {
      if (removed.has(board.id)) return false;
      return board.cards.some(
        (card) =>
          card.type === 'board' &&
          card.boardId === boardId &&
          !(
            deletingCard &&
            board.id === deletingCard.boardId &&
            card.id === deletingCard.cardId
          ),
      );
    });

  const visit = (boardId: string) => {
    if (removed.has(boardId) || isStillReferenced(boardId)) return;
    const board = data.boards.find((item) => item.id === boardId);
    if (!board) return;

    removed.add(boardId);
    result.push(board);

    board.cards.forEach((card) => {
      if (card.type === 'board') visit(card.boardId);
    });
  };

  visit(rootBoardId);
  return result;
}
