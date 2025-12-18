/*
File: index.js
Author: Fenil Patel
Course: COMP 4610 - GUI Programming I
Assignment: HW5 - Implementing a Bit of Scrabble

Overview:
- Uses jQuery UI draggable/droppable to drag tiles from the rack to the board.
- Enforces a single horizontal word: at least 2 letters, no gaps, and adjacency after the first tile.
- Computes score using tile values and applies board multipliers (DL/DW) from the given board strip.
- Tracks total score, remaining tiles, and a "highest score" value.

Sources used/cited:
- jQuery 1.12.4 and jQuery UI 1.12.1 (draggable/droppable):
  https://code.jquery.com/jquery-1.12.4.min.js
  https://code.jquery.com/ui/1.12.1/jquery-ui.min.js
  https://code.jquery.com/ui/1.12.1/themes/smoothness/jquery-ui.css
*/

let bag = [];
let totalScore = 0;
let bestScore = null;

const BOARD_SIZE = 15;
const RACK_SIZE = 7;

const bonusLayout = [
  "normal","normal","dw","normal","normal",
  "normal","dl","normal","dl","normal",
  "normal","normal","dw","normal","normal"
];

/*
  These x-positions are measured grid lines from the board strip image.
  Using image-accurate coordinates prevents the overlay squares from drifting
  when the board image is displayed at its natural size.
*/
const boardLines = [2, 74, 151, 226, 301, 374, 450, 522, 598, 672, 747, 822, 899, 974, 1050, 1125];

const TILE_PAD = 6;

let boardState = new Array(BOARD_SIZE).fill(null);
let rackState = new Array(RACK_SIZE).fill(null);
let tileIdCounter = 1;

$(document).ready(function () {
  buildBoard();
  buildRack();

  $("#playWordBtn").on("click", playWord);
  $("#restartBtn").on("click", restartGame);

  restartGame();
});

function buildBoard() {
  $("#boardRow").empty();

  for (let i = 0; i < BOARD_SIZE; i++) {
    const leftLine = boardLines[i];
    const rightLine = boardLines[i + 1];

    // Create an invisible square that sits *inside* the black borders
    const left = leftLine + 6;
    const width = (rightLine - leftLine) - 12;

    const $sq = $("<div></div>")
      .addClass("square")
      .attr("id", "sq-" + i)
      .attr("data-index", i)
      .attr("data-bonus", bonusLayout[i])
      .css({ left: left + "px", width: width + "px" });

    // Droppable target for board squares
    $sq.droppable({
      accept: ".tile",
      tolerance: "intersect",
      classes: { "ui-droppable-active": "dropActive" },
      drop: function (event, ui) {
        const targetIndex = parseInt($(this).attr("data-index"), 10);
        handleDropToBoard(targetIndex, ui.draggable);
      }
    });

    $("#boardRow").append($sq);
  }
}

function buildRack() {
  $("#rack").empty();

  /*
    Slot placement tuned for the rack image at 640px wide.
    If your rack slots are a few pixels off, only adjust these two numbers.
  */
  const RACK_X_START = 165;
  const RACK_GAP = 62;

  for (let i = 0; i < RACK_SIZE; i++) {
    const $slot = $("<div></div>")
      .addClass("rackSlot")
      .attr("id", "rack-" + i)
      .attr("data-slot", i)
      .css("left", (RACK_X_START + i * RACK_GAP) + "px");

    // Droppable target for rack slots (allows returning tiles to rack)
    $slot.droppable({
      accept: ".tile",
      tolerance: "intersect",
      classes: { "ui-droppable-active": "dropActive" },
      drop: function (event, ui) {
        const slotIndex = parseInt($(this).attr("data-slot"), 10);
        handleDropToRack(slotIndex, ui.draggable);
      }
    });

    $("#rack").append($slot);
  }
}

function restartGame() {
  clearMessage();

  totalScore = 0;
  $("#totalScore").text(totalScore);

  bestScore = null;
  $("#bestScore").text("—");

  for (let letter in ScrabbleTiles) {
    if (ScrabbleTiles.hasOwnProperty(letter)) {
      ScrabbleTiles[letter]["number-remaining"] = ScrabbleTiles[letter]["original-distribution"];
    }
  }

  rebuildBagFromCounts();
  clearBoard(true);
  clearRack(true);

  dealTilesToFillRack();

  updateTilesRemaining();
  updateWordUI();
}

function rebuildBagFromCounts() {
  // Build a simple "bag array" where each entry is one tile letter.
  bag = [];
  for (let letter in ScrabbleTiles) {
    if (ScrabbleTiles.hasOwnProperty(letter)) {
      const count = ScrabbleTiles[letter]["number-remaining"];
      for (let i = 0; i < count; i++) bag.push(letter);
    }
  }
}

function clearBoard(removeTiles) {
  for (let i = 0; i < BOARD_SIZE; i++) {
    boardState[i] = null;
    if (removeTiles) $("#sq-" + i).find("img.tile").remove();
  }
}

function clearRack(removeTiles) {
  for (let i = 0; i < RACK_SIZE; i++) {
    rackState[i] = null;
    if (removeTiles) $("#rack-" + i).find("img.tile").remove();
  }
}

function dealTilesToFillRack() {
  // Fill empty rack slots until rack has 7 tiles or the bag is empty.
  for (let i = 0; i < RACK_SIZE; i++) {
    if (rackState[i] === null && bag.length > 0) {
      const letter = drawRandomTileLetter();
      if (letter === null) break;

      const tileId = "tile-" + tileIdCounter++;
      const value = ScrabbleTiles[letter]["value"];
      const $tile = makeTileElement(tileId, letter, value);

      $("#rack-" + i).append($tile);
      snapTile($tile);

      rackState[i] = tileId;
    }
  }
  updateTilesRemaining();
}

function drawRandomTileLetter() {
  // Pull a random letter from the bag array and decrement remaining count.
  if (bag.length === 0) return null;

  const idx = Math.floor(Math.random() * bag.length);
  const letter = bag[idx];
  bag.splice(idx, 1);

  if (ScrabbleTiles[letter] && ScrabbleTiles[letter]["number-remaining"] > 0) {
    ScrabbleTiles[letter]["number-remaining"]--;
  }
  return letter;
}

function makeTileElement(tileId, letter, value) {
  // Map letters to the provided tile images.
  const fileName = (letter === "_")
    ? "Scrabble_Tile_Blank.jpg"
    : ("Scrabble_Tile_" + letter + ".jpg");

  const $img = $("<img>")
    .addClass("tile")
    .attr("id", tileId)
    .attr("alt", letter)
    .attr("data-letter", letter)
    .attr("data-value", value)
    .attr("src", "Scrabble_Tiles/" + fileName);

  // Fallback prevents invisible/broken tiles if a filename mismatch occurs.
  $img.on("error", function () {
    $(this).off("error");
    $(this).attr("src", "Scrabble_Tiles/Scrabble_Tile_Blank.jpg");
  });

  // Enable drag behavior with jQuery UI.
  $img.draggable({
    revert: "invalid",
    containment: "document",
    start: function () { clearMessage(); }
  });

  return $img;
}

function snapTile($tile) {
  // Force tile to sit in the top-left interior of its container.
  $tile.css({ top: TILE_PAD + "px", left: TILE_PAD + "px" });
}

function handleDropToBoard(targetIndex, $tile) {
  // Prevent overwriting an occupied square.
  if (boardState[targetIndex] !== null) {
    bounceBack($tile, "That square is already occupied.");
    return;
  }

  // Only allow dragging from rack -> board (not board -> board).
  const parentId = $tile.parent().attr("id") || "";
  if (parentId.indexOf("rack-") !== 0) {
    bounceBack($tile, "Tiles can only be dragged from the rack to the board.");
    return;
  }

  // Enforce adjacency and no-gap rule for a single continuous word.
  const placed = getPlacedIndices();
  if (placed.length > 0) {
    const adjacent = placed.some(i => Math.abs(i - targetIndex) === 1);
    if (!adjacent) {
      bounceBack($tile, "After the first tile, each new tile must be placed directly next to an existing tile.");
      return;
    }

    const newIndices = placed.concat([targetIndex]).sort((a, b) => a - b);
    for (let i = newIndices[0]; i <= newIndices[newIndices.length - 1]; i++) {
      if (newIndices.indexOf(i) === -1) {
        bounceBack($tile, "Tiles must form one continuous word with no gaps.");
        return;
      }
    }
  }

  removeTileFromWhereverItWas($tile);

  $("#sq-" + targetIndex).append($tile);
  snapTile($tile);

  boardState[targetIndex] = {
    letter: $tile.attr("data-letter"),
    value: parseInt($tile.attr("data-value"), 10),
    tileId: $tile.attr("id")
  };

  updateWordUI();
}

function handleDropToRack(slotIndex, $tile) {
  // Prevent overwriting an occupied rack slot.
  if (rackState[slotIndex] !== null) {
    bounceBack($tile, "That rack slot is already occupied.");
    return;
  }

  removeTileFromWhereverItWas($tile);

  $("#rack-" + slotIndex).append($tile);
  snapTile($tile);

  rackState[slotIndex] = $tile.attr("id");

  updateWordUI();
}

function removeTileFromWhereverItWas($tile) {
  // Remove tile from whichever structure currently references it.
  const tileId = $tile.attr("id");

  for (let i = 0; i < BOARD_SIZE; i++) {
    if (boardState[i] && boardState[i].tileId === tileId) {
      boardState[i] = null;
      break;
    }
  }

  for (let i = 0; i < RACK_SIZE; i++) {
    if (rackState[i] === tileId) {
      rackState[i] = null;
      break;
    }
  }
}

function getPlacedIndices() {
  const arr = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (boardState[i] !== null) arr.push(i);
  }
  return arr;
}

function buildWordText() {
  const indices = getPlacedIndices().sort((a, b) => a - b);
  let word = "";
  for (let idx of indices) word += boardState[idx].letter;
  return word;
}

function computeCurrentWordScore() {
  // Score = sum(letter values with DL applied) then multiply by DW (if any).
  const indices = getPlacedIndices().sort((a, b) => a - b);
  if (indices.length === 0) return 0;

  let sum = 0;
  let wordMult = 1;

  for (let idx of indices) {
    const tile = boardState[idx];
    let letterScore = tile.value;

    const bonus = $("#sq-" + idx).attr("data-bonus");
    if (bonus === "dl") letterScore *= 2;
    if (bonus === "dw") wordMult *= 2;

    sum += letterScore;
  }

  return sum * wordMult;
}

function hasNoGaps() {
  // A word has no gaps if every square between min/max placed indices has a tile.
  const indices = getPlacedIndices().sort((a, b) => a - b);
  if (indices.length <= 1) return true;

  for (let i = indices[0]; i <= indices[indices.length - 1]; i++) {
    if (boardState[i] === null) return false;
  }
  return true;
}

function updateWordUI() {
  const word = buildWordText();
  $("#wordText").text(word.length ? word : "—");
  $("#wordScore").text(computeCurrentWordScore());
}

function playWord() {
  clearMessage();

  // Validate basic requirements before scoring.
  const placedCount = getPlacedIndices().length;
  if (placedCount < 2) {
    showMessage("Your word must contain at least 2 letters.");
    return;
  }
  if (!hasNoGaps()) {
    showMessage("Your word must be continuous with no gaps.");
    return;
  }

  // Valid placement => score and clear.
  const wordScore = computeCurrentWordScore();
  totalScore += wordScore;
  $("#totalScore").text(totalScore);

  if (bestScore === null || totalScore > bestScore) {
    bestScore = totalScore;
    $("#bestScore").text(bestScore);
  }

  // Clear board for the next word.
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (boardState[i] !== null) {
      $("#sq-" + i).find("img.tile").remove();
      boardState[i] = null;
    }
  }

  updateWordUI();

  // Refill rack back to 7 tiles (if bag still has tiles).
  dealTilesToFillRack();

  if (bag.length === 0 && rackIsEmpty()) {
    showMessage("No tiles remaining. Game over!");
  }
}

function rackIsEmpty() {
  for (let i = 0; i < RACK_SIZE; i++) {
    if ($("#rack-" + i).find("img.tile").length > 0) return false;
  }
  return true;
}

function updateTilesRemaining() {
  $("#tilesRemaining").text(bag.length);
}

function bounceBack($tile, msg) {
  // Force immediate revert for this drop attempt (then restore default behavior).
  showMessage(msg);
  $tile.draggable("option", "revert", true);
  setTimeout(function () { $tile.draggable("option", "revert", "invalid"); }, 0);
}

function showMessage(msg) { $("#messages").text(msg); }
function clearMessage() { $("#messages").text(""); }
