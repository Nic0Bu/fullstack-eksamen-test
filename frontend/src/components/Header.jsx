import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppearance } from '../context/AppearanceContext';
import { userApi } from '../api/userApi';
import styles from './Header.module.scss';

const Header = () => {
  const { user, accessToken, logout } = useAuth();
  const { appearance, updateAppearance } = useAppearance();
  const [showAppearance, setShowAppearance] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const saveAppearance = async (key, value) => {
    updateAppearance(key, value);
    if (user && accessToken) {
      await userApi.update(accessToken, user._id, { appearance: { ...appearance, [key]: value } });
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo}>🎲 SpanishPokerDice</Link>

        <nav className={styles.nav}>
          <NavLink to="/lobby" className={({ isActive }) => isActive ? styles.active : ''}>Lobby</NavLink>
          <NavLink to="/tournaments" className={({ isActive }) => isActive ? styles.active : ''}>Tournaments</NavLink>
          <NavLink to="/about-game" className={({ isActive }) => isActive ? styles.active : ''}>About Game</NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => `${styles.adminLink} ${isActive ? styles.active : ''}`}>Admin</NavLink>
          )}
        </nav>

        <div className={styles.right}>
          {/* Appearance panel toggle */}
          <button className={styles.appearanceBtn} onClick={() => setShowAppearance((v) => !v)} title="Appearance">
            🎨
          </button>

          {showAppearance && (
            <div className={styles.appearancePanel}>
              <div className={styles.setting}>
                <label>Theme</label>
                <select value={appearance.theme} onChange={(e) => saveAppearance('theme', e.target.value)}>
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </div>
              <div className={styles.setting}>
                <label>Board Color</label>
                <input type="color" value={appearance.boardColor} onChange={(e) => saveAppearance('boardColor', e.target.value)} />
              </div>
              <div className={styles.setting}>
                <label>Sound</label>
                <input type="checkbox" checked={appearance.sound} onChange={(e) => saveAppearance('sound', e.target.checked)} />
              </div>
              <div className={styles.setting}>
                <label>Lobby Size</label>
                <input type="number" min={1} max={20} value={appearance.lobbySize} onChange={(e) => saveAppearance('lobbySize', Number(e.target.value))} />
              </div>
            </div>
          )}

          {user ? (
            <>
              <Link to={`/profile/${user._id}`} className={styles.profileLink}>
                {user.profileImageUrl
                  ? <img src={user.profileImageUrl} alt={user.username} className={styles.avatar} />
                  : <span className={styles.avatarPlaceholder}>{user.username[0].toUpperCase()}</span>}
                <span>{user.username}</span>
              </Link>
              <button className="btn ghost" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn ghost">Log in</Link>
              <Link to="/register" className="btn primary">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
