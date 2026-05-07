import styles from './StaticPage.module.scss';

const AboutGamePage = () => (
  <div className={`page ${styles.static}`}>
    <h1>About Spanish Poker Dice</h1>
    <p>Spanish Poker Dice (also known as Dados Póker) is a dice game played with five standard dice. The goal is to form the best poker hand from your dice rolls.</p>
    <h2>Hand Rankings</h2>
    <ol>
      <li><strong>Five of a kind</strong> — all five dice show the same value</li>
      <li><strong>Four of a kind</strong> — four dice show the same value</li>
      <li><strong>Full house</strong> — three of a kind + a pair</li>
      <li><strong>Straight</strong> — 1-2-3-4-5 or 2-3-4-5-6 (if straights are allowed)</li>
      <li><strong>Three of a kind</strong></li>
      <li><strong>Two pair</strong></li>
      <li><strong>One pair</strong></li>
      <li><strong>High card</strong></li>
    </ol>
    <h2>How to Play</h2>
    <p>Each round, players roll five dice. You can hold dice you want to keep and re-roll the rest. After rolling, a betting phase begins: you can bet, match, raise, or fold. When all active players have matched or folded, dice are revealed and the best hand wins the pot.</p>
    <h2>Time Controls</h2>
    <p>Each player has a total time budget (10, 30, or 90 seconds) for all their decisions in a game. Running out of time means your dice are still rolled, but you can&apos;t hold any — and you always match the pot.</p>
  </div>
);

export default AboutGamePage;
