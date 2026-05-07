import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import styles from './AuthPage.module.scss';

const RegisterPage = () => {
  const [form, setForm] = useState({ username: '', email: '', password: '', age: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.register({ ...form, age: Number(form.age) });
      setSuccess('Account created! Check your email for a verification link.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <div className="success-msg">{success}</div>
          <p style={{ marginTop: 16 }}>
            Didn&apos;t get the email?{' '}
            <button className="btn ghost" onClick={() => authApi.resendVerification(form.email)}>
              Resend
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Create account</h1>
        <p className={styles.sub}>Join the Spanish Poker Dice community</p>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label>Username</label>
            <input className="input" value={form.username} onChange={set('username')} minLength={2} maxLength={20} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="input" type="email" value={form.email} onChange={set('email')} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input className="input" type="password" value={form.password} onChange={set('password')} minLength={6} required />
          </div>
          <div className="form-group">
            <label>Age</label>
            <input className="input" type="number" value={form.age} onChange={set('age')} min={18} required />
          </div>
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <p className={styles.switch}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
