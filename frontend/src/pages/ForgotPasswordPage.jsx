import { useState } from 'react';
import { authApi } from '../api/authApi';
import styles from './AuthPage.module.scss';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.forgotPassword(email);
      setMsg(data.message);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Forgot password</h1>
        <p className={styles.sub}>Enter your email and we&apos;ll send a reset link</p>
        {msg && <div className="success-msg">{msg}</div>}
        {!msg && (
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className="form-group">
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button className="btn primary" disabled={loading}>{loading ? 'Sending...' : 'Send reset link'}</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
