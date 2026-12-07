import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, Check, X, AlertCircle } from 'lucide-react';
import { apiPost } from '../api.js';

/**
 * Change Password Component
 * Handles both mandatory and normal password changes
 * @param {boolean} mandatory - If true, shows mandatory change flow (no current password required)
 * @param {function} onCancel - Optional callback for cancel button (used when embedded in Settings)
 */
export default function ChangePassword({ mandatory = false, onCancel }) {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  
  const [showPasswords, setShowPasswords] = useState({
    current: false,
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
    
    // Validation
    if (!mandatory && !formData.currentPassword) {
      setError('Current password is required');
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
    
    if (!mandatory && formData.currentPassword === formData.newPassword) {
      setError('New password must be different from current password');
      return;
    }
    
    setLoading(true);
    
    try {
      const endpoint = mandatory ? '/auth/force-change-password' : '/auth/change-password';
      const payload = mandatory 
        ? { newPassword: formData.newPassword, confirmPassword: formData.confirmPassword }
        : { currentPassword: formData.currentPassword, newPassword: formData.newPassword };
      
      // Wait for backend confirmation
      await apiPost(endpoint, payload);
      
      // Password updated successfully in backend
      setSuccess(true);
      
      // Store success message in sessionStorage to survive the logout
      sessionStorage.setItem('sms_password_change_success', 'Password updated successfully. Please log in with your new password.');
      
      // Clear session and redirect to login after 2 seconds
      setTimeout(() => {
        // Trigger the app-wide session cleanup mechanism
        window.dispatchEvent(new Event('sms:session-expired'));
      }, 2000);
      
    } catch (err) {
      console.error('Password change error:', err);
      setError(err.message || 'Failed to change password');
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
          <h2 style={styles.successTitle}>Password Changed Successfully!</h2>
          <p style={styles.successMessage}>
            Your password has been updated. You will be redirected to the login page shortly.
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
          <h1 style={styles.title}>
            {mandatory ? 'Change Your Password' : 'Change Password'}
          </h1>
          <p style={styles.subtitle}>
            {mandatory 
              ? 'For security reasons, you must change your password before continuing.'
              : 'Update your password to keep your account secure.'
            }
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
          {!mandatory && (
            <div style={styles.fieldGroup}>
              <label htmlFor="currentPassword" style={styles.label}>
                Current Password *
              </label>
              <div style={styles.inputWrapper}>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={showPasswords.current ? 'text' : 'password'}
                  value={formData.currentPassword}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="Enter your current password"
                  required={!mandatory}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('current')}
                  style={styles.eyeButton}
                  aria-label={showPasswords.current ? 'Hide password' : 'Show password'}
                >
                  {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}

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
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('new')}
                style={styles.eyeButton}
                aria-label={showPasswords.new ? 'Hide password' : 'Show password'}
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
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('confirm')}
                style={styles.eyeButton}
                aria-label={showPasswords.confirm ? 'Hide password' : 'Show password'}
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

          <div style={styles.buttonGroup}>
            {!mandatory && (
              <button
                type="button"
                onClick={onCancel || (() => window.history.back())}
                style={styles.cancelButton}
                disabled={loading}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              style={{
                ...styles.submitButton,
                ...(mandatory ? { width: '100%' } : {})
              }}
              disabled={loading || !isPasswordValid()}
            >
              {loading ? 'Changing Password...' : 'Change Password'}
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
  buttonGroup: {
    display: 'flex',
    gap: '12px',
    marginTop: '8px',
  },
  cancelButton: {
    flex: 1,
    padding: '12px 24px',
    background: '#ffffff',
    border: '1px solid #e1e9e4',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  submitButton: {
    flex: 1,
    padding: '12px 24px',
    background: '#2d8e6a',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s',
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
