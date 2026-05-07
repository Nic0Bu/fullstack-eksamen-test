import styles from './StaticPage.module.scss';

const PrivacyPage = () => (
  <div className={`page ${styles.static}`}>
    <h1>Privacy Policy</h1>
    <p>Last updated: May 2026</p>
    <h2>Data We Collect</h2>
    <ul>
      <li>Account information: username, email address, age</li>
      <li>Game data: match history, Elo ratings, points</li>
      <li>Optional profile data: bio, profile image</li>
    </ul>
    <h2>How We Use Your Data</h2>
    <p>Your data is used solely to operate the platform — to authenticate you, track your game history, and calculate your Elo rating. We do not sell or share your data with third parties.</p>
    <h2>Security</h2>
    <p>Passwords are hashed using bcrypt. Sessions use short-lived JWT access tokens stored in memory and refresh tokens in httpOnly cookies.</p>
    <h2>Contact</h2>
    <p>For privacy concerns, contact the platform admin through the site.</p>
  </div>
);

export default PrivacyPage;
