# HW5 - Implementing a Bit of Scrabble

**Name:** Fenil Patel  
**Course:** COMP 4610 - GUI Programming I  
**Section:** 201
**Assignment:** HW5  

---

## Description / Complete Write-Up (Implemented Features)

This project implements a simplified, single-row version of Scrabble using HTML/CSS/JavaScript and jQuery UI. The page displays a one-line Scrabble board strip and a tile rack. The user can drag tiles from the rack onto the board to form one horizontal word.

### Implemented Features
- **Random tile drawing / distribution**
  - Uses the zip folder provided `Scrabble_Pieces_AssociativeArray_Jesse.js` distribution object.
  - Maintains a “bag” of remaining tiles and updates the remaining count as tiles are drawn.

- **Drag and drop interaction**
  - Tiles are draggable using jQuery UI.
  - Board squares and rack slots are droppable targets.
  - Tiles are only allowed to move from rack → board (not board → board).
  - Tiles can be moved back to the rack if an empty rack slot exists.

- **Word placement rules**
  - The submitted word must contain at least 2 letters.
  - Tiles must form one continuous word with no gaps.
  - After placing the first tile, every new tile must be placed adjacent (left/right) to an existing tile.
  - If an invalid move happens, the tile automatically reverts and a short message is shown.

- **Scoring**
  - Score is computed from tile values.
  - Bonus squares are applied based on the provided board strip:
    - DL doubles that letter’s value.
    - DW doubles the whole word score (multipliers stack if multiple DW squares are used).
  - Tracks:
    - current word text
    - current word score
    - total score
    - remaining tiles
    - highest score so far

- **Alignment**
  - The board and rack overlays are locked to the real image pixel sizes so tiles snap correctly.

---

## How To Run
1. Put all files in the same directory:
   - `index.html`, `index.css`, `index.js`, `Scrabble_Pieces_AssociativeArray_Jesse.js`
   - `Scrabble_Board_OneLine.png`, `scrabble-tile-holder-406774_640.png`
   - `Scrabble_Tiles/` folder containing all tile images
2. Open `index.html` in a browser.

---

## Sources (Cited)
- jQuery 1.12.4: https://code.jquery.com/jquery-1.12.4.min.js  
- jQuery UI 1.12.1: https://code.jquery.com/ui/1.12.1/jquery-ui.min.js  
  - UI CSS theme: https://code.jquery.com/ui/1.12.1/themes/smoothness/jquery-ui.css  
- Reference page used only for general layout inspiration (provided by instructor):  
  https://yongcho.github.io/GUI-Programming-1/assignment9.html  
- Zip folder provided starter file: `Scrabble_Pieces_AssociativeArray_Jesse.js`  
- Provided tile and board images in assignment assets

---
