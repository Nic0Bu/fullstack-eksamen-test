// Web Component: <dice-poker-board match-id="..." user-id="..." board-color="#1c2130"></dice-poker-board>
// The main game board. Manages local game UI state.
// Communicates with the React GamePage wrapper via custom events and attribute changes.
//
// Attributes updated by React: game-state (JSON), board-color
// Events fired to React: 'board-holds-changed', 'board-bet-action'

class DicePokerBoard extends HTMLElement {
  static get observedAttributes() {
    return ['game-state', 'board-color', 'user-id', 'sound-enabled'];
  }

  connectedCallback() {
    this.render();
    // Listen for holds-changed from child dice-poker-player
    this.addEventListener('holds-changed', (e) => {
      this.dispatchEvent(new CustomEvent('board-holds-changed', {
        bubbles: true,
        detail: e.detail,
      }));
    });
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  _getGameState() {
    try { return JSON.parse(this.getAttribute('game-state') || '{}'); } catch { return {}; }
  }

  _handleBet(action, amount = 0) {
    this.dispatchEvent(new CustomEvent('board-bet-action', {
      bubbles: true,
      detail: { action, amount: Number(amount) },
    }));
  }

  render() {
    const gs = this._getGameState();
    const userId = this.getAttribute('user-id') || '';
    const boardColor = this.getAttribute('board-color') || '#1c2130';
    const soundEnabled = this.getAttribute('sound-enabled') === 'true';

    const players = gs.players || [];
    const gameState = gs.gameState || {};
    const status = gs.status || 'waiting';
    const phase = gameState.phase || 'rolling';
    const revealed = phase === 'reveal' || phase === 'round-end';

    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });

    const playersHTML = players.map((p) => {
      const uid = String(p.userId?._id || p.userId || '');
      const isSelf = uid === userId;
      const myDice = (gameState.rolls || {})[uid] || [1, 1, 1, 1, 1];
      const myHolds = (gameState.holds || {})[uid] || [false, false, false, false, false];
      const myBet = (gameState.bets || {})[uid];
      const myStack = (gameState.stacks || {})[uid] || 0;
      const folded = myBet?.action === 'fold';
      const username = p.userId?.username || 'Player';
      const avatar = p.userId?.profileImageUrl || '';

      return `
        <dice-poker-player
          username="${username}"
          avatar="${avatar}"
          dice='${JSON.stringify(isSelf ? myDice : [1,1,1,1,1])}'
          holds='${JSON.stringify(myHolds)}'
          stack="${myStack}"
          is-self="${isSelf}"
          folded="${folded}"
          revealed="${revealed}"
        ></dice-poker-player>
      `;
    }).join('');

    const bettingControls = phase === 'betting' && players.some(p => String(p.userId?._id || p.userId) === userId)
      ? `
        <div class="betting-controls">
          <button class="btn-fold" onclick="this.getRootNode().host._handleBet('fold')">Fold</button>
          <button class="btn-match" onclick="this.getRootNode().host._handleBet('match')">Match (${gameState.highestBet || 0} pts)</button>
          <div class="raise-group">
            <input id="raise-amount" type="number" min="1" placeholder="Amount" />
            <button class="btn-raise" onclick="this.getRootNode().host._handleBet('raise', this.getRootNode().getElementById('raise-amount').value)">Raise</button>
          </div>
        </div>
      ` : '';

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        .board {
          background: ${boardColor};
          border-radius: 16px;
          padding: 20px;
          min-height: 300px;
        }
        .waiting-msg { color: #aaa; text-align: center; padding: 40px; font-size: 1.1rem; }
        .players-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 16px;
          margin: 16px 0;
        }
        .monitor-wrapper { margin-bottom: 16px; }
        .betting-controls {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-wrap: wrap;
          margin-top: 16px;
          padding: 12px;
          background: rgba(255,255,255,0.05);
          border-radius: 8px;
        }
        button {
          padding: 8px 18px;
          border: none;
          border-radius: 6px;
          font-size: 0.95rem;
          cursor: pointer;
          font-weight: bold;
        }
        .btn-fold { background: #e55; color: white; }
        .btn-match { background: #4a9eff; color: white; }
        .btn-raise { background: #4eff91; color: #111; }
        .raise-group { display: flex; gap: 6px; align-items: center; }
        input { padding: 8px; border-radius: 6px; border: 1px solid #555; background: #222; color: white; width: 80px; }
        .result-banner {
          background: #4eff9133;
          border: 2px solid #4eff91;
          border-radius: 10px;
          padding: 12px 20px;
          color: #4eff91;
          font-weight: bold;
          font-size: 1.1rem;
          margin-top: 16px;
          text-align: center;
        }
      </style>
      <div class="board">
        ${status === 'waiting'
          ? `<div class="waiting-msg">Waiting for players to join... (${players.length}/${gs.maxPlayers || '?'})</div>`
          : `
            <div class="monitor-wrapper">
              <dice-poker-monitor
                round="${gameState.currentRound || 1}"
                total-rounds="${gs.variant?.rounds || 3}"
                phase="${phase}"
                pot="${gameState.pot || 0}"
                highest-bet="${gameState.highestBet || 0}"
              ></dice-poker-monitor>
            </div>
            <div class="players-grid">${playersHTML}</div>
            ${bettingControls}
            ${status === 'completed' ? `<div class="result-banner">Game Over! Winner: ${gs.outcome?.winner ? 'See results below' : 'Draw'}</div>` : ''}
          `
        }
      </div>
    `;
  }
}

customElements.define('dice-poker-board', DicePokerBoard);
