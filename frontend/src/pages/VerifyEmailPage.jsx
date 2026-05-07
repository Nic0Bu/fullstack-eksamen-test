import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../api/authApi';
import styles from './AuthPage.module.scss';

const VerifyEmailPage = () => {
  const [status, setStatus] = useState('verifying'); // 'verifying' | 'success' | 'error'
  const [message, setMessage] = useState('');
  const [params] = useSearchParams();
  const code = params.get('code');

  useEffect(() => {
    if (!code) { setStatus('error'); setMessage('No verification code in URL'); return; }
    authApi.verifyEmail(code)
      .then((data) => { setStatus('success'); setMessage(data.message); })
      .catch((err) => { setStatus('error'); setMessage(err.message); });
  }, [code]);

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Email Verification</h1>
        {status === 'verifying' && <p>Verifying your email...</p>}
        {status === 'success' && (
          <>
            <div className="success-msg">{message}</div>
            <Link to="/login" className="btn primary" style={{ marginTop: 16, display: 'inline-block' }}>Go to login</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="error-msg">{message}</div>
            <p style={{ marginTop: 16, fontSize: '0.9rem' }}>
              The code may have expired. <Link to="/register">Register again</Link> or request a new link.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;
