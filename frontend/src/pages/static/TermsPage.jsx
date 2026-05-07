import styles from './StaticPage.module.scss';

const TermsPage = () => (
  <div className={`page ${styles.static}`}>
    <h1>Terms &amp; Conditions</h1>
    <p>By using Spanish Poker Dice Platform, you agree to the following:</p>
    <h2>Eligibility</h2>
    <p>You must be at least 18 years old to register and play.</p>
    <h2>Account Conduct</h2>
    <ul>
      <li>Do not cheat, exploit bugs, or use automated tools</li>
      <li>Treat other players respectfully in comments</li>
      <li>One account per person</li>
    </ul>
    <h2>Points</h2>
    <p>Points on this platform have no monetary value. They exist solely for game mechanics and are not redeemable for cash or any other benefit.</p>
    <h2>Account Termination</h2>
    <p>We reserve the right to ban accounts that violate these terms.</p>
  </div>
);

export default TermsPage;
