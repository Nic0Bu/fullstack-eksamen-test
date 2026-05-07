import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.scss';

const NotFoundPage = () => (
  <div className={styles.page}>
    <div className={styles.content}>
      <div className={styles.dice}>🎲</div>
      <h1>404</h1>
      <h2>Page not found</h2>
      <p>This page rolled off the table.</p>
      <Link to="/" className="btn primary">Back to home</Link>
    </div>
  </div>
);

export default NotFoundPage;
