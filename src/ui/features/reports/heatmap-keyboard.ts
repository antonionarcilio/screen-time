export interface CellPosition {
  row: number;
  column: number;
}

const clamp = (value: number, last: number) => Math.min(Math.max(value, 0), last);

/**
 * Where an arrow, Home or End key moves the focus inside a grid, staying inside its edges. Returns
 * null for keys the grid does not handle, so they keep their normal behaviour (Tab, typing).
 *
 * @example moveCellPosition({ row: 0, column: 0 }, 'ArrowDown', 7, 24) // { row: 1, column: 0 }
 */
export function moveCellPosition(
  from: CellPosition,
  key: string,
  rowCount: number,
  columnCount: number,
): CellPosition | null {
  const lastRow = rowCount - 1;
  const lastColumn = columnCount - 1;
  const moves: Record<string, CellPosition> = {
    ArrowUp: { row: clamp(from.row - 1, lastRow), column: from.column },
    ArrowDown: { row: clamp(from.row + 1, lastRow), column: from.column },
    ArrowLeft: { row: from.row, column: clamp(from.column - 1, lastColumn) },
    ArrowRight: { row: from.row, column: clamp(from.column + 1, lastColumn) },
    Home: { row: from.row, column: 0 },
    End: { row: from.row, column: lastColumn },
  };
  return moves[key] ?? null;
}
