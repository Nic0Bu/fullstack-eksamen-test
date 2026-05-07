import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import styles from './AuthPage.module.scss';

const ResetPasswordPage = () => {
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get('code');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await authApi.resetPassword(code, password);
      setMsg(data.message);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Reset password</h1>
        {msg && <div className="success-msg">{msg}</div>}
        {error && <div className="error-msg">{error}</div>}
        {!msg && (
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className="form-group">
              <label>New password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
            </div>
            <button className="btn primary">Set new password</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
