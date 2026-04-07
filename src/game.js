export const BOARD_SIZE = 8;
export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const BACK_RANK = ["r", "n", "b", "q", "k", "b", "n", "r"];
const KNIGHT_OFFSETS = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1]
];
const KING_OFFSETS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1]
];
const SLIDING_DIRECTIONS = {
  b: [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1]
  ],
  r: [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ],
  q: [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ]
};
const PIECE_LETTERS = {
  p: "",
  n: "N",
  b: "B",
  r: "R",
  q: "Q",
  k: "K"
};

function createEmptyBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
}

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function cloneCastlingRights(rights) {
  return {
    w: { ...rights.w },
    b: { ...rights.b }
  };
}

function cloneCaptured(captured) {
  return {
    w: [...captured.w],
    b: [...captured.b]
  };
}

export function createInitialBoard() {
  const board = createEmptyBoard();

  for (let column = 0; column < BOARD_SIZE; column += 1) {
    board[0][column] = `b${BACK_RANK[column]}`;
    board[1][column] = "bp";
    board[6][column] = "wp";
    board[7][column] = `w${BACK_RANK[column]}`;
  }

  return board;
}

export function oppositeColor(color) {
  return color === "w" ? "b" : "w";
}

export function pieceColor(piece) {
  return piece ? piece[0] : null;
}

export function pieceType(piece) {
  return piece ? piece[1] : null;
}

export function squareToCoords(square) {
  if (typeof square !== "string" || square.length !== 2) {
    return null;
  }

  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]);

  if (file === -1 || Number.isNaN(rank) || rank < 1 || rank > 8) {
    return null;
  }

  return {
    row: 8 - rank,
    column: file
  };
}

export function coordsToSquare(row, column) {
  if (!isWithinBoard(row, column)) {
    return null;
  }

  return `${FILES[column]}${8 - row}`;
}

function isWithinBoard(row, column) {
  return row >= 0 && row < BOARD_SIZE && column >= 0 && column < BOARD_SIZE;
}

export function getPieceAt(board, square) {
  const coords = squareToCoords(square);
  if (!coords) {
    return null;
  }

  return board[coords.row][coords.column];
}

function setPieceAt(board, square, piece) {
  const coords = squareToCoords(square);
  if (!coords) {
    return;
  }

  board[coords.row][coords.column] = piece;
}

function createBaseState(overrides = {}) {
  return {
    board: overrides.board ? cloneBoard(overrides.board) : createInitialBoard(),
    turn: overrides.turn ?? "w",
    castlingRights: overrides.castlingRights
      ? cloneCastlingRights(overrides.castlingRights)
      : {
          w: { kingside: true, queenside: true },
          b: { kingside: true, queenside: true }
        },
    enPassantTarget: overrides.enPassantTarget ?? null,
    halfmoveClock: overrides.halfmoveClock ?? 0,
    fullmoveNumber: overrides.fullmoveNumber ?? 1,
    moveHistory: overrides.moveHistory
      ? overrides.moveHistory.map((entry) => ({ ...entry }))
      : [],
    captured: overrides.captured ? cloneCaptured(overrides.captured) : { w: [], b: [] },
    lastMove: overrides.lastMove ? { ...overrides.lastMove } : null
  };
}

function evaluateGameState(state) {
  const check = isKingInCheck(state.board, state.turn);
  const legalMoves = getAllLegalMoves(state, state.turn);

  let result = "playing";
  let winner = null;

  if (legalMoves.length === 0) {
    result = check ? "checkmate" : "stalemate";
    winner = check ? oppositeColor(state.turn) : null;
  } else if (check) {
    result = "check";
  }

  return {
    ...state,
    check,
    result,
    winner
  };
}

export function createInitialState(overrides = {}) {
  return evaluateGameState(createBaseState(overrides));
}

export function findKingSquare(board, color) {
  const target = `${color}k`;

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      if (board[row][column] === target) {
        return coordsToSquare(row, column);
      }
    }
  }

  return null;
}

export function isSquareAttacked(board, square, attackingColor) {
  const coords = squareToCoords(square);
  if (!coords) {
    return false;
  }

  const pawnRow = coords.row + (attackingColor === "w" ? 1 : -1);
  for (const offset of [-1, 1]) {
    const pawnColumn = coords.column + offset;
    if (isWithinBoard(pawnRow, pawnColumn) && board[pawnRow][pawnColumn] === `${attackingColor}p`) {
      return true;
    }
  }

  for (const [rowOffset, columnOffset] of KNIGHT_OFFSETS) {
    const row = coords.row + rowOffset;
    const column = coords.column + columnOffset;
    if (isWithinBoard(row, column) && board[row][column] === `${attackingColor}n`) {
      return true;
    }
  }

  for (const [rowOffset, columnOffset] of KING_OFFSETS) {
    const row = coords.row + rowOffset;
    const column = coords.column + columnOffset;
    if (isWithinBoard(row, column) && board[row][column] === `${attackingColor}k`) {
      return true;
    }
  }

  for (const type of ["b", "r", "q"]) {
    for (const [rowStep, columnStep] of SLIDING_DIRECTIONS[type]) {
      let row = coords.row + rowStep;
      let column = coords.column + columnStep;

      while (isWithinBoard(row, column)) {
        const piece = board[row][column];
        if (piece) {
          if (pieceColor(piece) === attackingColor && ["q", type].includes(pieceType(piece))) {
            return true;
          }
          break;
        }
        row += rowStep;
        column += columnStep;
      }
    }
  }

  return false;
}

export function isKingInCheck(board, color) {
  const kingSquare = findKingSquare(board, color);
  if (!kingSquare) {
    return false;
  }

  return isSquareAttacked(board, kingSquare, oppositeColor(color));
}

function buildMove(from, to, piece, overrides = {}) {
  return {
    from,
    to,
    piece,
    capture: overrides.capture ?? null,
    special: overrides.special ?? null,
    requiresPromotion: overrides.requiresPromotion ?? false
  };
}

function addPawnMove(moves, from, to, piece, capture = null, special = null) {
  const { row } = squareToCoords(to);
  const color = pieceColor(piece);
  const promotionRow = color === "w" ? 0 : 7;

  moves.push(
    buildMove(from, to, piece, {
      capture,
      special,
      requiresPromotion: row === promotionRow
    })
  );
}

function generatePawnMoves(state, square, piece) {
  const moves = [];
  const { row, column } = squareToCoords(square);
  const color = pieceColor(piece);
  const direction = color === "w" ? -1 : 1;
  const startRow = color === "w" ? 6 : 1;

  const oneStepRow = row + direction;
  if (isWithinBoard(oneStepRow, column) && !state.board[oneStepRow][column]) {
    addPawnMove(moves, square, coordsToSquare(oneStepRow, column), piece);

    const twoStepRow = row + direction * 2;
    if (row === startRow && !state.board[twoStepRow][column]) {
      addPawnMove(moves, square, coordsToSquare(twoStepRow, column), piece, null, "double-pawn");
    }
  }

  for (const columnOffset of [-1, 1]) {
    const targetRow = row + direction;
    const targetColumn = column + columnOffset;

    if (!isWithinBoard(targetRow, targetColumn)) {
      continue;
    }

    const targetSquare = coordsToSquare(targetRow, targetColumn);
    const targetPiece = state.board[targetRow][targetColumn];

    if (targetPiece && pieceColor(targetPiece) !== color) {
      addPawnMove(moves, square, targetSquare, piece, targetPiece);
      continue;
    }

    if (state.enPassantTarget === targetSquare) {
      const adjacentPiece = state.board[row][targetColumn];
      if (adjacentPiece === `${oppositeColor(color)}p`) {
        addPawnMove(moves, square, targetSquare, piece, adjacentPiece, "en-passant");
      }
    }
  }

  return moves;
}

function generateKnightMoves(state, square, piece) {
  const moves = [];
  const { row, column } = squareToCoords(square);
  const color = pieceColor(piece);

  for (const [rowOffset, columnOffset] of KNIGHT_OFFSETS) {
    const nextRow = row + rowOffset;
    const nextColumn = column + columnOffset;

    if (!isWithinBoard(nextRow, nextColumn)) {
      continue;
    }

    const targetPiece = state.board[nextRow][nextColumn];
    if (!targetPiece || pieceColor(targetPiece) !== color) {
      moves.push(
        buildMove(square, coordsToSquare(nextRow, nextColumn), piece, {
          capture: targetPiece
        })
      );
    }
  }

  return moves;
}

function generateSlidingMoves(state, square, piece, directions) {
  const moves = [];
  const { row, column } = squareToCoords(square);
  const color = pieceColor(piece);

  for (const [rowStep, columnStep] of directions) {
    let nextRow = row + rowStep;
    let nextColumn = column + columnStep;

    while (isWithinBoard(nextRow, nextColumn)) {
      const targetPiece = state.board[nextRow][nextColumn];
      const targetSquare = coordsToSquare(nextRow, nextColumn);

      if (!targetPiece) {
        moves.push(buildMove(square, targetSquare, piece));
      } else {
        if (pieceColor(targetPiece) !== color) {
          moves.push(
            buildMove(square, targetSquare, piece, {
              capture: targetPiece
            })
          );
        }
        break;
      }

      nextRow += rowStep;
      nextColumn += columnStep;
    }
  }

  return moves;
}

function canCastle(state, color, side) {
  const row = color === "w" ? 7 : 0;
  const opponent = oppositeColor(color);
  const kingSquare = coordsToSquare(row, 4);

  if (state.board[row][4] !== `${color}k` || isSquareAttacked(state.board, kingSquare, opponent)) {
    return false;
  }

  if (side === "kingside") {
    return (
      state.castlingRights[color].kingside &&
      state.board[row][5] === null &&
      state.board[row][6] === null &&
      state.board[row][7] === `${color}r` &&
      !isSquareAttacked(state.board, coordsToSquare(row, 5), opponent) &&
      !isSquareAttacked(state.board, coordsToSquare(row, 6), opponent)
    );
  }

  return (
    state.castlingRights[color].queenside &&
    state.board[row][1] === null &&
    state.board[row][2] === null &&
    state.board[row][3] === null &&
    state.board[row][0] === `${color}r` &&
    !isSquareAttacked(state.board, coordsToSquare(row, 3), opponent) &&
    !isSquareAttacked(state.board, coordsToSquare(row, 2), opponent)
  );
}

function generateKingMoves(state, square, piece) {
  const moves = [];
  const { row, column } = squareToCoords(square);
  const color = pieceColor(piece);

  for (const [rowOffset, columnOffset] of KING_OFFSETS) {
    const nextRow = row + rowOffset;
    const nextColumn = column + columnOffset;

    if (!isWithinBoard(nextRow, nextColumn)) {
      continue;
    }

    const targetPiece = state.board[nextRow][nextColumn];
    if (!targetPiece || pieceColor(targetPiece) !== color) {
      moves.push(
        buildMove(square, coordsToSquare(nextRow, nextColumn), piece, {
          capture: targetPiece
        })
      );
    }
  }

  if (canCastle(state, color, "kingside")) {
    moves.push(
      buildMove(square, coordsToSquare(row, 6), piece, {
        special: "castle-kingside"
      })
    );
  }

  if (canCastle(state, color, "queenside")) {
    moves.push(
      buildMove(square, coordsToSquare(row, 2), piece, {
        special: "castle-queenside"
      })
    );
  }

  return moves;
}

function generatePseudoMoves(state, square) {
  const piece = getPieceAt(state.board, square);
  if (!piece) {
    return [];
  }

  switch (pieceType(piece)) {
    case "p":
      return generatePawnMoves(state, square, piece);
    case "n":
      return generateKnightMoves(state, square, piece);
    case "b":
      return generateSlidingMoves(state, square, piece, SLIDING_DIRECTIONS.b);
    case "r":
      return generateSlidingMoves(state, square, piece, SLIDING_DIRECTIONS.r);
    case "q":
      return generateSlidingMoves(state, square, piece, SLIDING_DIRECTIONS.q);
    case "k":
      return generateKingMoves(state, square, piece);
    default:
      return [];
  }
}

function applyMoveToBoard(state, move, promotion = "q") {
  const board = cloneBoard(state.board);
  const color = pieceColor(move.piece);
  const movingType = pieceType(move.piece);
  const promotionType = ["q", "r", "b", "n"].includes(promotion) ? promotion : "q";
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);

  let capturedPiece = move.capture;
  let capturedSquare = move.to;

  setPieceAt(board, move.from, null);

  if (move.special === "en-passant") {
    const capturedRow = toCoords.row + (color === "w" ? 1 : -1);
    capturedSquare = coordsToSquare(capturedRow, toCoords.column);
    capturedPiece = board[capturedRow][toCoords.column];
    board[capturedRow][toCoords.column] = null;
  }

  if (move.special === "castle-kingside") {
    board[fromCoords.row][7] = null;
    board[fromCoords.row][5] = `${color}r`;
  }

  if (move.special === "castle-queenside") {
    board[fromCoords.row][0] = null;
    board[fromCoords.row][3] = `${color}r`;
  }

  const placedPiece = move.requiresPromotion ? `${color}${promotionType}` : move.piece;
  board[toCoords.row][toCoords.column] = placedPiece;

  const castlingRights = cloneCastlingRights(state.castlingRights);

  if (movingType === "k") {
    castlingRights[color].kingside = false;
    castlingRights[color].queenside = false;
  }

  if (movingType === "r") {
    if (move.from === "a1") {
      castlingRights.w.queenside = false;
    } else if (move.from === "h1") {
      castlingRights.w.kingside = false;
    } else if (move.from === "a8") {
      castlingRights.b.queenside = false;
    } else if (move.from === "h8") {
      castlingRights.b.kingside = false;
    }
  }

  if (capturedPiece === "wr") {
    if (capturedSquare === "a1") {
      castlingRights.w.queenside = false;
    } else if (capturedSquare === "h1") {
      castlingRights.w.kingside = false;
    }
  }

  if (capturedPiece === "br") {
    if (capturedSquare === "a8") {
      castlingRights.b.queenside = false;
    } else if (capturedSquare === "h8") {
      castlingRights.b.kingside = false;
    }
  }

  const enPassantTarget =
    move.special === "double-pawn"
      ? coordsToSquare((fromCoords.row + toCoords.row) / 2, fromCoords.column)
      : null;

  return {
    board,
    castlingRights,
    enPassantTarget,
    capturedPiece,
    placedPiece
  };
}

function isMoveLegal(state, move) {
  const simulated = applyMoveToBoard(state, move);
  return !isKingInCheck(simulated.board, pieceColor(move.piece));
}

function createMoveNotation(move, promotion, nextState) {
  let notation;

  if (move.special === "castle-kingside") {
    notation = "O-O";
  } else if (move.special === "castle-queenside") {
    notation = "O-O-O";
  } else if (pieceType(move.piece) === "p") {
    notation = move.capture ? `${move.from[0]}x${move.to}` : move.to;

    if (move.requiresPromotion) {
      const promotionType = ["q", "r", "b", "n"].includes(promotion) ? promotion : "q";
      notation += `=${promotionType.toUpperCase()}`;
    }

    if (move.special === "en-passant") {
      notation += " e.p.";
    }
  } else {
    notation = `${PIECE_LETTERS[pieceType(move.piece)]}${move.capture ? "x" : ""}${move.to}`;
  }

  if (nextState.result === "checkmate") {
    notation += "#";
  } else if (nextState.check) {
    notation += "+";
  }

  return notation;
}

export function getLegalMoves(state, square, color = state.turn) {
  const piece = getPieceAt(state.board, square);
  if (!piece || pieceColor(piece) !== color) {
    return [];
  }

  return generatePseudoMoves(state, square).filter((move) => isMoveLegal(state, move));
}

export function getAllLegalMoves(state, color = state.turn) {
  const moves = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      const piece = state.board[row][column];
      if (piece && pieceColor(piece) === color) {
        moves.push(...getLegalMoves(state, coordsToSquare(row, column), color));
      }
    }
  }

  return moves;
}

export function movePiece(state, options) {
  const legalMove = getLegalMoves(state, options.from).find((move) => move.to === options.to);
  if (!legalMove) {
    return state;
  }

  const actingColor = state.turn;
  const promotion = options.promotion ?? "q";
  const applied = applyMoveToBoard(state, legalMove, promotion);
  const captured = cloneCaptured(state.captured);

  if (applied.capturedPiece) {
    captured[actingColor].push(applied.capturedPiece);
  }

  const nextState = evaluateGameState(
    createBaseState({
      board: applied.board,
      turn: oppositeColor(actingColor),
      castlingRights: applied.castlingRights,
      enPassantTarget: applied.enPassantTarget,
      halfmoveClock:
        pieceType(legalMove.piece) === "p" || applied.capturedPiece ? 0 : state.halfmoveClock + 1,
      fullmoveNumber: actingColor === "b" ? state.fullmoveNumber + 1 : state.fullmoveNumber,
      moveHistory: state.moveHistory,
      captured,
      lastMove: {
        from: legalMove.from,
        to: legalMove.to,
        piece: applied.placedPiece
      }
    })
  );

  const notation = createMoveNotation(legalMove, promotion, nextState);

  return {
    ...nextState,
    moveHistory: [
      ...state.moveHistory,
      {
        color: actingColor,
        from: legalMove.from,
        to: legalMove.to,
        piece: applied.placedPiece,
        capture: applied.capturedPiece,
        notation
      }
    ]
  };
}

export function createEmptyState(overrides = {}) {
  return evaluateGameState(
    createBaseState({
      board: overrides.board ?? createEmptyBoard(),
      turn: overrides.turn ?? "w",
      castlingRights:
        overrides.castlingRights ?? {
          w: { kingside: false, queenside: false },
          b: { kingside: false, queenside: false }
        },
      enPassantTarget: overrides.enPassantTarget ?? null,
      halfmoveClock: overrides.halfmoveClock ?? 0,
      fullmoveNumber: overrides.fullmoveNumber ?? 1,
      moveHistory: overrides.moveHistory ?? [],
      captured: overrides.captured ?? { w: [], b: [] },
      lastMove: overrides.lastMove ?? null
    })
  );
}
