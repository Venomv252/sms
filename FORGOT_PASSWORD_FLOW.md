# Forgot Password Feature Flow

## User Journey

```
┌─────────────────────────────────────────────────────────────────┐
│                         LOGIN PAGE                              │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  Username: [________________]                           │    │
│  │  Password: [________________]  👁️                       │    │
│  │                                                          │    │
│  │  [Forgot Password?] ← User clicks here                  │    │
│  │                                                          │    │
│  │  [        Sign In        ]                              │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                   FORGOT PASSWORD PAGE                          │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  📧 Forgot Password?                                    │    │
│  │                                                          │    │
│  │  Enter your email or username                           │    │
│  │                                                          │    │
│  │  Email/Username: [________________]                     │    │
│  │                                                          │    │
│  │  [   Send Reset Instructions   ]                        │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      SUCCESS MESSAGE                            │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  ✅ Check Your Email                                    │    │
│  │                                                          │    │
│  │  If an account exists, you will receive password       │    │
│  │  reset instructions shortly.                            │    │
│  │                                                          │    │
│  │  [← Back to Login]                                      │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                  EMAIL (Future Implementation)                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  Subject: Password Reset Request                        │    │
│  │                                                          │    │
│  │  Hi [User],                                             │    │
│  │                                                          │    │
│  │  Click here to reset your password:                     │    │
│  │  http://yoursite.com/reset-password?token=abc123        │    │
│  │                                                          │    │
│  │  This link expires in 1 hour.                           │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    RESET PASSWORD PAGE                          │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  🔐 Reset Your Password                                 │    │
│  │                                                          │    │
│  │  New Password:     [________________] 👁️               │    │
│  │  Confirm Password: [________________] 👁️               │    │
│  │                                                          │    │
│  │  Password Requirements:                                 │    │
│  │  ✅ At least 8 characters                              │    │
│  │  ✅ One uppercase letter                               │    │
│  │  ✅ One lowercase letter                               │    │
│  │  ✅ One number                                         │    │
│  │                                                          │    │
│  │  [      Reset Password      ]                           │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                   PASSWORD RESET SUCCESS                        │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  ✅ Password Reset Successful!                          │    │
│  │                                                          │    │
│  │  Your password has been updated. Redirecting to        │    │
│  │  login page...                                          │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                      [Back to LOGIN PAGE]
```

## Backend Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                    REQUEST PASSWORD RESET                        │
└──────────────────────────────────────────────────────────────────┘
                              ↓
        POST /api/auth/forgot-password
        { identifier: "user@email.com" }
                              ↓
┌──────────────────────────────────────────────────────────────────┐
│  1. Find user by email or username                               │
│  2. Generate secure random token (32 bytes)                      │
│  3. Hash token with SHA-256                                      │
│  4. Store hash in password_reset_tokens table                    │
│  5. Set expiration (1 hour from now)                             │
│  6. [Future] Send email with reset link                          │
│  7. Return generic success message                               │
└──────────────────────────────────────────────────────────────────┘
                              ↓
                    Token stored in database:
        ┌────────────────────────────────────┐
        │ id: uuid                           │
        │ userId: "user-uuid"                │
        │ tokenHash: "sha256-hash..."        │
        │ expiresAt: 2024-12-05 15:30:00    │
        │ createdAt: 2024-12-05 14:30:00    │
        └────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────────┐
│                        RESET PASSWORD                            │
└──────────────────────────────────────────────────────────────────┘
                              ↓
        POST /api/auth/reset-password
        {
          token: "original-token",
          newPassword: "NewPass123",
          confirmPassword: "NewPass123"
        }
                              ↓
┌──────────────────────────────────────────────────────────────────┐
│  1. Hash received token with SHA-256                             │
│  2. Find matching tokenHash in database                          │
│  3. Check if token exists and not expired                        │
│  4. Validate password strength                                   │
│  5. Hash new password with bcrypt                                │
│  6. Update user password                                         │
│  7. Set mustChangePassword = false                               │
│  8. Increment tokenVersion (invalidate all sessions)             │
│  9. Delete used reset token                                      │
│  10. Delete all user's refresh tokens                            │
│  11. Return success                                              │
└──────────────────────────────────────────────────────────────────┘
```

## Security Features

```
┌─────────────────────────────────────────────────────────────────┐
│                       SECURITY LAYERS                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  🔒 TOKEN SECURITY                                              │
│  • Cryptographically secure random generation                   │
│  • SHA-256 hashing before storage                               │
│  • Never stored in plain text                                   │
│  • One-time use (deleted after use)                             │
│  • 1-hour expiration                                            │
│                                                                  │
│  🛡️ INFORMATION DISCLOSURE PREVENTION                          │
│  • Generic success messages                                     │
│  • No indication if user exists                                 │
│  • Constant-time comparisons                                    │
│  • Simulated delays for non-existent users                      │
│                                                                  │
│  ✅ PASSWORD VALIDATION                                         │
│  • Minimum 8 characters                                         │
│  • Must contain uppercase letter                                │
│  • Must contain lowercase letter                                │
│  • Must contain number                                          │
│  • Maximum 72 characters (bcrypt limit)                         │
│                                                                  │
│  🚪 SESSION MANAGEMENT                                          │
│  • Invalidates all existing sessions                            │
│  • Increments tokenVersion                                      │
│  • Deletes all refresh tokens                                   │
│  • Requires re-login from all devices                           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema

```sql
-- password_reset_tokens table
CREATE TABLE password_reset_tokens (
    id              TEXT PRIMARY KEY,
    userId          TEXT NOT NULL,
    tokenHash       TEXT UNIQUE NOT NULL,  -- SHA-256 hash
    expiresAt       TIMESTAMP NOT NULL,    -- 1 hour from creation
    createdAt       TIMESTAMP DEFAULT NOW(),
    
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_password_reset_tokens_userId ON password_reset_tokens(userId);
CREATE INDEX idx_password_reset_tokens_expiresAt ON password_reset_tokens(expiresAt);
```

## API Endpoints

### Request Password Reset
```http
POST /api/auth/forgot-password
Content-Type: application/json

{
  "identifier": "user@example.com"  // or username
}

Response: 200 OK
{
  "status": "success",
  "message": "If an account exists with that email or username, you will receive password reset instructions."
}
```

### Reset Password
```http
POST /api/auth/reset-password
Content-Type: application/json

{
  "token": "abc123def456...",
  "newPassword": "NewPassword123",
  "confirmPassword": "NewPassword123"
}

Response: 200 OK
{
  "status": "success",
  "message": "Password reset successfully. You can now log in with your new password."
}
```

## Error Handling

```
Common Errors:

❌ Invalid Token
   → "Invalid or expired reset token"
   → User needs to request new reset

❌ Expired Token
   → "Reset token has expired. Please request a new password reset."
   → Token automatically deleted from database

❌ Weak Password
   → "Password must contain at least one uppercase letter"
   → User shown specific requirements

❌ Passwords Don't Match
   → "Passwords do not match"
   → User must re-enter confirmation

❌ Missing Fields
   → "Token, new password, and confirmation are required"
   → All fields mandatory
```
