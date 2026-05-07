import { Link, NavLink } from 'react-router-dom';
import styles from './AdminLayout.module.scss';

const AdminLayout = ({ children }) => (
  <div className={styles.layout}>
    <header className={styles.header}>
      <Link to="/" className={styles.logo}>🎲 SpanishPokerDice</Link>
      <nav className={styles.nav}>
        <NavLink to="/admin" end className={({ isActive }) => isActive ? styles.active : ''}>Dashboard</NavLink>
        <NavLink to="/admin/users" className={({ isActive }) => isActive ? styles.active : ''}>Users</NavLink>
        <NavLink to="/admin/comments" className={({ isActive }) => isActive ? styles.active : ''}>Comments</NavLink>
        <NavLink to="/admin/tournaments/create" className={({ isActive }) => isActive ? styles.active : ''}>Create Tournament</NavLink>
      </nav>
    </header>
    <main className={styles.main}>{children}</main>
  </div>
);

export default AdminLayout;
