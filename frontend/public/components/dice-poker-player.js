// Web Component: <dice-poker-player username="Nic" dice="[1,2,3,4,5]" holds="[false,false,false,false,false]" stack="50" is-self="true"></dice-poker-player>
// Shows one player's info and their 5 dice. Only the player themselves can hold dice.

class DicePokerPlayer extends HTMLElement {
  static get observedAttributes() {
    return ['username', 'dice', 'holds', 'stack', 'is-self', 'folded', 'revealed', 'avatar'];
  }

  connectedCallback() {
    this.render();
    // Listen for die-toggled events from child dice
    this.addEventListener('die-toggled', (e) => {
      if (this.getAttribute('is-self') !== 'true') return;
      const holds = this._getHolds();
      holds[e.detail.index] = e.detail.held;
      this.setAttribute('holds', JSON.stringify(holds));
      this.dispatchEvent(new CustomEvent('holds-changed', {
        bubbles: true,
        detail: { holds },
      }));
    });
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  _getDice() {
    try { return JSON.parse(this.getAttribute('dice') || '[1,1,1,1,1]'); } catch { return [1,1,1,1,1]; }
  }

  _getHolds() {
    try { return JSON.parse(this.getAttribute('holds') || '[false,false,false,false,false]'); } catch { return [false,false,false,false,false]; }
  }

  render() {
    const username = this.getAttribute('username') || 'Player';
    const avatar = this.getAttribute('avatar') || '';
    const dice = this._getDice();
    const holds = this._getHolds();
    const stack = this.getAttribute('stack') || '0';
    const isSelf = this.getAttribute('is-self') === 'true';
    const folded = this.getAttribute('folded') === 'true';
    const revealed = this.getAttribute('revealed') === 'true';

    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });

    const diceHTML = dice.map((val, i) => `
      <dice-poker-die
        value="${revealed || isSelf ? val : 1}"
        held="${holds[i]}"
        data-index="${i}"
        owner="${isSelf ? 'self' : 'other'}"
        revealed="${revealed}"
        disabled="${!isSelf || folded}"
      ></dice-poker-die>
    `).join('');

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        .player {
          background: rgba(255,255,255,0.05);
          border: 2px solid ${isSelf ? '#4a9eff' : '#444'};
          border-radius: 12px;
          padding: 12px 16px;
          opacity: ${folded ? '0.5' : '1'};
        }
        .player-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }
        .avatar {
          width: 36px; height: 36px;
          border-radius: 50%;
          background: #4a9eff;
          overflow: hidden;
          font-size: 14px;
          display: flex; align-items: center; justify-content: center;
          color: white; font-weight: bold;
        }
        .avatar img { width: 100%; height: 100%; object-fit: cover; }
        .username { font-weight: bold; color: ${isSelf ? '#4a9eff' : 'white'}; }
        .stack { font-size: 0.85rem; color: #aaa; }
        .badge { font-size: 0.75rem; background: ${isSelf ? '#4a9eff' : '#666'}; color: white; border-radius: 4px; padding: 2px 6px; }
        .dice-row { display: flex; gap: 8px; flex-wrap: wrap; }
        .folded-label { color: #e55; font-weight: bold; margin-top: 8px; }
      </style>
      <div class="player">
        <div class="player-header">
          <div class="avatar">
            ${avatar ? `<img src="${avatar}" alt="${username}" />` : username[0].toUpperCase()}
          </div>
          <div>
            <div class="username">${username} <span class="badge">${isSelf ? 'You' : 'Opponent'}</span></div>
            <div class="stack">${stack} pts in stack</div>
          </div>
        </div>
        <div class="dice-row">${diceHTML}</div>
        ${folded ? '<div class="folded-label">FOLDED</div>' : ''}
        ${!revealed && !isSelf && !folded ? '<div style="color:#aaa;font-size:0.8rem;margin-top:6px;">Dice hidden until reveal</div>' : ''}
      </div>
    `;
  }
}

customElements.define('dice-poker-player', DicePokerPlayer);
