import { Game } from './core/Game';

// Global styles
const style = document.createElement('style');
style.textContent = `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    overflow: hidden;
    background: #000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  canvas {
    display: block;
  }
`;
document.head.appendChild(style);

// Initialize and start game
const game = new Game();
game.start();
