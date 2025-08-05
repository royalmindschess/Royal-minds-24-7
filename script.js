
let board = null
let game = new Chess()
let engine = new Worker('stockfish.js')
let statusEl = document.getElementById('status')

function onDragStart (source, piece, position, orientation) {
  if (game.game_over() || (game.turn() === 'w' && piece.search(/^b/) !== -1) ||
      (game.turn() === 'b' && piece.search(/^w/) !== -1)) {
    return false
  }
}

function onDrop (source, target) {
  let move = game.move({
    from: source,
    to: target,
    promotion: 'q'
  })

  if (move === null) return 'snapback'
  updateStatus()
  window.setTimeout(makeBestMove, 250)
}

function makeBestMove () {
  engine.postMessage('position fen ' + game.fen())
  engine.postMessage('go depth 10')
}

engine.onmessage = function (event) {
  if (event.data.startsWith('bestmove')) {
    let move = event.data.split(' ')[1]
    game.move({ from: move.substring(0, 2), to: move.substring(2, 4), promotion: 'q' })
    board.position(game.fen())
    updateStatus()
  }
}

function updateStatus () {
  let status = ''
  let moveColor = 'White'
  if (game.turn() === 'b') {
    moveColor = 'Black'
  }

  if (game.in_checkmate()) {
    status = 'Game over, ' + moveColor + ' is in checkmate.'
  } else if (game.in_draw()) {
    status = 'Game over, drawn position'
  } else {
    status = moveColor + ' to move'
    if (game.in_check()) {
      status += ', ' + moveColor + ' is in check'
    }
  }

  // Show current ECO opening (simple version)
  const eco = getEco(game.history())
  if (eco) {
    status += ' | Opening: ' + eco.name + ' (' + eco.code + ')'
  }

  statusEl.innerHTML = status
}

function getEco(moves) {
  for (let i = ecoBook.length - 1; i >= 0; i--) {
    if (JSON.stringify(ecoBook[i].moves) === JSON.stringify(moves.slice(0, ecoBook[i].moves.length))) {
      return ecoBook[i]
    }
  }
  return null
}

let config = {
  draggable: true,
  position: 'start',
  onDragStart: onDragStart,
  onDrop: onDrop
}

board = Chessboard('board', config)
updateStatus()


function loadFEN() {
  let fen = document.getElementById('fenInput').value;
  if (fen && game.load(fen)) {
    board.position(fen);
    updateStatus();
    setTimeout(makeBestMove, 500);
  } else {
    alert('Invalid FEN. Please try again.');
  }
}
