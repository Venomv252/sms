import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, Check, AlertCircle } from 'lucide-react';
import { apiPost } from '../api.js';
import './ForgotPassword.css';

/**
 * Forgot Password Component
 * Allows users to request a password reset link via email or username
 */
export default function ForgotPassword() {
  const navigate = useNavigate();
  
  const [identifier, setIdentifier] = useState(''); // email or username
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!identifier.trim()) {
      setError('Please enter your email or username');
      return;
    }
    
    setLoading(true);
    
    try {
      await apiPost('/auth/forgot-password', { identifier: identifier.trim() });
      setSuccess(true);
    } catch (err) {
      console.error('Password reset request error:', err);
      // Show generic message for security (don't reveal if user exists)
      setError(
        err.message || 
        'Unable to process your request. Please try again or contact support.'
      );
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={styles.container}>
        <div style={styles.successCard}>
          <div style={styles.successIcon}>
            <Check size={48} color="#059669" />
          </div>
          <h2 style={styles.successTitle}>Check Your Email</h2>
          <p style={styles.successMessage}>
            If an account exists with that email or username, you will receive password reset 
            instructions shortly. Please check your inbox and spam folder.
          </p>
          <button
            onClick={() => navigate('/login')}
            style={styles.backButton}
          >
            <ArrowLeft size={16} />
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <button
          onClick={() => navigate('/login')}
          style={styles.backLink}
          aria-label="Back to login"
        >
          <ArrowLeft size={18} />
          Back to Login
        </button>

        <div style={styles.header}>
          <div style={styles.iconWrapper}>
            <Mail size={32} color="#2d8e6a" />
          </div>
          <h1 style={styles.title}>Forgot Password?</h1>
          <p style={styles.subtitle}>
            Enter your email address or username and we'll send you instructions 
            to reset your password.
          </p>
        </div>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.fieldGroup}>
            <label htmlFor="identifier" style={styles.label}>
              Email or Username
            </label>
            <div style={styles.inputWrapper}>
              <Mail size={18} style={styles.inputIcon} />
              <input
                id="identifier"
                name="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                style={styles.input}
                placeholder="Enter your email or username"
                required
                autoFocus
                autoComplete="username email"
              />
            </div>
          </div>

          <button
            type="submit"
            style={styles.submitButton}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Instructions'}
          </button>
        </form>

        <div style={styles.infoBox}>
          <AlertCircle size={16} />
          <p style={styles.infoText}>
            For security reasons, you will receive an email only if an account 
            exists with the provided information. If you don't receive an email 
            within 5 minutes, please contact your school administrator.
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    background: '#f4f7f5',
  },
  card: {
    width: '100%',
    maxWidth: '480px',
    background: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
    padding: '40px 32px',
    position: 'relative',
  },
  successCard: {
    width: '100%',
    maxWidth: '480px',
    background: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
    padding: '60px 32px',
    textAlign: 'center',
  },
  backLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    margin: '-10px -4px 20px',
    background: 'none',
    border: 'none',
    color: '#6d7c75',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'color 0.2s',
    fontFamily: 'inherit',
  },
  header: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  iconWrapper: {
    display: 'inline-flex',
    padding: '16px',
    background: 'rgba(45, 142, 106, 0.1)',
    borderRadius: '50%',
    marginBottom: '16px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#6d7c75',
    lineHeight: '1.5',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    background: '#fee2e2',
    color: '#dc2626',
    borderRadius: '10px',
    marginBottom: '24px',
    fontSize: '13px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#18352b',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  input: {
    width: '100%',
    padding: '12px 14px 12px 44px',
    border: '1px solid #e1e9e4',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'inherit',
    color: '#18352b',
    transition: 'all 0.2s',
    outline: 'none',
  },
  inputIcon: {
    position: 'absolute',
    left: '14px',
    color: '#6d7c75',
  },
  submitButton: {
    width: '100%',
    padding: '12px 24px',
    background: '#2d8e6a',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: 'inherit',
  },
  infoBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    marginTop: '24px',
    padding: '12px 14px',
    background: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  infoText: {
    fontSize: '12px',
    color: '#6b7280',
    lineHeight: '1.5',
    margin: 0,
  },
  successIcon: {
    display: 'inline-flex',
    padding: '20px',
    background: '#d1fae5',
    borderRadius: '50%',
    marginBottom: '24px',
  },
  successTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '12px',
  },
  successMessage: {
    fontSize: '14px',
    color: '#6d7c75',
    lineHeight: '1.6',
    marginBottom: '32px',
  },
  backButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 24px',
    background: '#2d8e6a',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: 'inherit',
  },
};
