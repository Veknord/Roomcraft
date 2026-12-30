# Roomcraft

Furnish **Little Loft**, a one-room isometric pixel art game. Place all eight pieces to finish the level. Any arrangement that fits works. Enjoy the view or play again.

## Play offline

If you have the standalone `Roomcraft.html`, open it in your browser. The game, font, sounds and artwork are bundled in that single file. It works offline and needs no install or local server. Refreshing the page starts a fresh room.

## Controls

- Drag a piece onto the floor, or select it and then tap a spot. Green means it fits. The rug may go under any piece.
- Select a piece and use **Rotate** or **R** to switch between two orientations.
- Pick up a piece from the room or its checked slot in the tray to move it. Drop it back in the tray to remove it. An invalid drop leaves the old layout intact.
- Use **Undo** or **Z** to step back. The circular arrow resets the room after confirmation.
- For keyboard play, Tab to a piece, press Enter, move along the two floor axes with the arrow keys, and press Enter again. Escape cancels and Delete returns a piece to the tray.

## Build from source

Use Node.js 22.13+ and npm. From the repository directory run

```sh
npm ci
npm test
npm run build
```

Open `dist/Roomcraft.html` directly or copy that file to another computer. For local development, run `npm run dev` and open the loopback address Vite prints.

The game uses TypeScript, Phaser 3 and the Jersey 10 typeface. Room, furniture and sky art are drawn locally with Canvas. The offline build includes the runtime and font license notices.
