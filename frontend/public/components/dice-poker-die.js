// Web Component: <dice-poker-die value="4" held="false"></dice-poker-die>
// Renders a single die face. Fires 'die-toggled' when clicked (to hold/unhold).

class DicePokerDie extends HTMLElement {
  static get observedAttributes() {
    return ['value', 'held', 'disabled', 'revealed'];
  }

  connectedCallback() {
    this.render();
    this.addEventListener('click', () => {
      if (this.getAttribute('disabled') === 'true') return;
      const isHeld = this.getAttribute('held') === 'true';
      this.setAttribute('held', String(!isHeld));
      this.dispatchEvent(new CustomEvent('die-toggled', {
        bubbles: true,
        detail: { index: Number(this.getAttribute('data-index')), held: !isHeld },
      }));
    });
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  getDots(value) {
    // Returns dot positions for values 1-6 as a grid layout string
    const patterns = {
      1: ['center'],
      2: ['top-right', 'bottom-left'],
      3: ['top-right', 'center', 'bottom-left'],
      4: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      5: ['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right'],
      6: ['top-left', 'top-right', 'mid-left', 'mid-right', 'bottom-left', 'bottom-right'],
    };
    return patterns[value] || [];
  }

  render() {
    const value = Number(this.getAttribute('value')) || 1;
    const held = this.getAttribute('held') === 'true';
    const revealed = this.getAttribute('revealed') === 'true';
    const dots = this.getDots(value);

    // Use shadow DOM to encapsulate styles
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: inline-block;
          cursor: pointer;
          user-select: none;
        }
        .die {
          width: 60px;
          height: 60px;
          background: ${held ? '#4a9eff' : 'white'};
          border: 3px solid ${held ? '#2277cc' : '#333'};
          border-radius: 10px;
          display: grid;
          grid-template-areas:
            "tl . tr"
            "ml c mr"
            "bl . br";
          grid-template-columns: 1fr 1fr 1fr;
          grid-template-rows: 1fr 1fr 1fr;
          padding: 6px;
          gap: 2px;
          box-sizing: border-box;
          transition: background 0.15s, border-color 0.15s, transform 0.1s;
          transform: ${held ? 'translateY(-4px)' : 'none'};
          box-shadow: ${held ? '0 4px 12px rgba(74,158,255,0.5)' : '0 2px 4px rgba(0,0,0,0.2)'};
        }
        .die.hidden {
          background: #555;
          border-color: #777;
        }
        .dot {
          width: 10px;
          height: 10px;
          background: ${held ? 'white' : '#222'};
          border-radius: 50%;
          align-self: center;
          justify-self: center;
        }
        .dot.top-left    { grid-area: tl; }
        .dot.top-right   { grid-area: tr; }
        .dot.mid-left    { grid-area: ml; }
        .dot.center      { grid-area: c; }
        .dot.mid-right   { grid-area: mr; }
        .dot.bottom-left { grid-area: bl; }
        .dot.bottom-right { grid-area: br; }
      </style>
      <div class="die ${!revealed && this.getAttribute('owner') !== 'self' ? 'hidden' : ''}">
        ${dots.map(pos => `<div class="dot ${pos}"></div>`).join('')}
      </div>
    `;
  }
}

customElements.define('dice-poker-die', DicePokerDie);
