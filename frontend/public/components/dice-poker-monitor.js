// Web Component: <dice-poker-monitor round="2" total-rounds="5" phase="betting" pot="30" highest-bet="10"></dice-poker-monitor>
// Shows current game status: round, phase, pot, and countdown.

class DicePokerMonitor extends HTMLElement {
  static get observedAttributes() {
    return ['round', 'total-rounds', 'phase', 'pot', 'highest-bet', 'time-left'];
  }

  connectedCallback() { this.render(); }
  attributeChangedCallback() { if (this.isConnected) this.render(); }

  render() {
    const round = this.getAttribute('round') || '1';
    const totalRounds = this.getAttribute('total-rounds') || '3';
    const phase = this.getAttribute('phase') || 'rolling';
    const pot = this.getAttribute('pot') || '0';
    const highestBet = this.getAttribute('highest-bet') || '0';
    const timeLeft = this.getAttribute('time-left');

    const phaseLabels = { rolling: '🎲 Rolling', betting: '💰 Betting', reveal: '👁 Reveal', 'round-end': '✅ Round End' };

    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        .monitor {
          background: rgba(0,0,0,0.3);
          border: 1px solid #444;
          border-radius: 10px;
          padding: 12px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          color: white;
          font-family: monospace;
        }
        .stat { text-align: center; }
        .stat-label { font-size: 0.7rem; color: #aaa; text-transform: uppercase; letter-spacing: 1px; }
        .stat-value { font-size: 1.3rem; font-weight: bold; color: #4a9eff; }
        .phase-badge {
          background: #4a9eff22;
          border: 1px solid #4a9eff;
          color: #4a9eff;
          border-radius: 6px;
          padding: 4px 12px;
          font-size: 0.9rem;
        }
        .timer { color: ${timeLeft < 10 ? '#e55' : '#4eff91'}; }
      </style>
      <div class="monitor">
        <div class="stat">
          <div class="stat-label">Round</div>
          <div class="stat-value">${round} / ${totalRounds}</div>
        </div>
        <div class="phase-badge">${phaseLabels[phase] || phase}</div>
        <div class="stat">
          <div class="stat-label">Pot</div>
          <div class="stat-value">${pot} pts</div>
        </div>
        <div class="stat">
          <div class="stat-label">Highest Bet</div>
          <div class="stat-value">${highestBet} pts</div>
        </div>
        ${timeLeft !== null ? `
        <div class="stat">
          <div class="stat-label">Time Left</div>
          <div class="stat-value timer">${timeLeft}s</div>
        </div>` : ''}
      </div>
    `;
  }
}

customElements.define('dice-poker-monitor', DicePokerMonitor);
