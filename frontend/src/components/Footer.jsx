import { Link, useLocation } from 'react-router-dom';
import styles from './Footer.module.scss';

const Footer = () => {
  const { pathname } = useLocation();
  // No footer on admin pages
  if (pathname.startsWith('/admin')) return null;

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <span className={styles.brand}>🎲 Spanish Poker Dice Platform</span>
        <nav className={styles.links}>
          <Link to="/about-us">About Us</Link>
          <Link to="/about-game">About the Game</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
        </nav>
        <span className={styles.copy}>© 2026 Spanish Poker Dice</span>
      </div>
    </footer>
  );
};

export default Footer;
