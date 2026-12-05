import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, Check, X, AlertCircle } from 'lucide-react';
import { apiPost } from '../api.js';

/**
 * Reset Password Component
 * Allows users to set a new password using a reset token
 */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  
  const [showPasswords, setShowPasswords] = useState({
    new: false,
    confirm: false,
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  // Password strength indicators
  const [passwordStrength, setPasswordStrength] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
  });

  // Check if token is present
  useEffect(() => {
    if (!token) {
      setError('Invalid or missing reset token. Please request a new password reset.');
    }
  }, [token]);

  // Validate password strength in real-time
  useEffect(() => {
    const { newPassword } = formData;
    setPasswordStrength({
      minLength: newPassword.length >= 8,
      hasUppercase: /[A-Z]/.test(newPassword),
      hasLowercase: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
    });
  }, [formData.newPassword]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const isPasswordValid = () => {
    return Object.values(passwordStrength).every(v => v === true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!token) {
      setError('Invalid reset token');
      return;
    }
    
    if (!formData.newPassword) {
      setError('New password is required');
      return;
    }
    
    if (!formData.confirmPassword) {
      setError('Please confirm your new password');
      return;
    }
    
    if (formData.newPassword !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (!isPasswordValid()) {
      setError('Password does not meet strength requirements');
      return;
    }
    
    setLoading(true);
    
    try {
      await apiPost('/auth/reset-password', {
        token,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword,
      });
      
      setSuccess(true);
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login', { 
          replace: true,
          state: { message: 'Password reset successfully. Please log in with your new password.' }
        });
      }, 3000);
      
    } catch (err) {
      console.error('Password reset error:', err);
      setError(
        err.message || 
        'Failed to reset password. The reset link may have expired. Please request a new one.'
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
          <h2 style={styles.successTitle}>Password Reset Successful!</h2>
          <p style={styles.successMessage}>
            Your password has been updated successfully. You will be redirected to the login page shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconWrapper}>
            <Lock size={32} color="#2d8e6a" />
          </div>
          <h1 style={styles.title}>Reset Your Password</h1>
          <p style={styles.subtitle}>
            Enter your new password below. Make sure it meets all the security requirements.
          </p>
        </div>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{error}</span>
            <button 
              onClick={() => setError('')} 
              style={styles.errorClose}
              aria-label="Close error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.fieldGroup}>
            <label htmlFor="newPassword" style={styles.label}>
              New Password *
            </label>
            <div style={styles.inputWrapper}>
              <input
                id="newPassword"
                name="newPassword"
                type={showPasswords.new ? 'text' : 'password'}
                value={formData.newPassword}
                onChange={handleChange}
                style={styles.input}
                placeholder="Enter your new password"
                required
                autoComplete="new-password"
                disabled={!token}
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('new')}
                style={styles.eyeButton}
                aria-label={showPasswords.new ? 'Hide password' : 'Show password'}
                disabled={!token}
              >
                {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label htmlFor="confirmPassword" style={styles.label}>
              Confirm New Password *
            </label>
            <div style={styles.inputWrapper}>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPasswords.confirm ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange}
                style={styles.input}
                placeholder="Re-enter your new password"
                required
                autoComplete="new-password"
                disabled={!token}
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('confirm')}
                style={styles.eyeButton}
                aria-label={showPasswords.confirm ? 'Hide password' : 'Show password'}
                disabled={!token}
              >
                {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Password Requirements */}
          <div style={styles.requirementsBox}>
            <div style={styles.requirementsTitle}>Password Requirements:</div>
            <div style={styles.requirementsList}>
              <div style={styles.requirement}>
                {passwordStrength.minLength ? (
                  <Check size={16} color="#059669" />
                ) : (
                  <X size={16} color="#dc2626" />
                )}
                <span style={{ color: passwordStrength.minLength ? '#059669' : '#6b7280' }}>
                  At least 8 characters
                </span>
              </div>
              <div style={styles.requirement}>
                {passwordStrength.hasUppercase ? (
                  <Check size={16} color="#059669" />
                ) : (
                  <X size={16} color="#dc2626" />
                )}
                <span style={{ color: passwordStrength.hasUppercase ? '#059669' : '#6b7280' }}>
                  One uppercase letter
                </span>
              </div>
              <div style={styles.requirement}>
                {passwordStrength.hasLowercase ? (
                  <Check size={16} color="#059669" />
                ) : (
                  <X size={16} color="#dc2626" />
                )}
                <span style={{ color: passwordStrength.hasLowercase ? '#059669' : '#6b7280' }}>
                  One lowercase letter
                </span>
              </div>
              <div style={styles.requirement}>
                {passwordStrength.hasNumber ? (
                  <Check size={16} color="#059669" />
                ) : (
                  <X size={16} color="#dc2626" />
                )}
                <span style={{ color: passwordStrength.hasNumber ? '#059669' : '#6b7280' }}>
                  One number
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            style={styles.submitButton}
            disabled={loading || !isPasswordValid() || !token}
          >
            {loading ? 'Resetting Password...' : 'Reset Password'}
          </button>

          <div style={styles.footerLinks}>
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={styles.textButton}
            >
              Back to Login
            </button>
            <span style={styles.separator}>•</span>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              style={styles.textButton}
            >
              Request New Link
            </button>
          </div>
        </form>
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
  errorClose: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    color: '#dc2626',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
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
    padding: '12px 44px 12px 14px',
    border: '1px solid #e1e9e4',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'inherit',
    color: '#18352b',
    transition: 'all 0.2s',
    outline: 'none',
  },
  eyeButton: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    color: '#6d7c75',
  },
  requirementsBox: {
    padding: '16px',
    background: '#f9fafb',
    borderRadius: '10px',
    border: '1px solid #e5e7eb',
  },
  requirementsTitle: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '12px',
  },
  requirementsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  requirement: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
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
    marginTop: '8px',
    fontFamily: 'inherit',
  },
  footerLinks: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    paddingTop: '8px',
  },
  textButton: {
    background: 'none',
    border: 'none',
    color: '#2d8e6a',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    textDecoration: 'none',
    fontFamily: 'inherit',
  },
  separator: {
    color: '#d1d5db',
    fontSize: '13px',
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
  },
};
