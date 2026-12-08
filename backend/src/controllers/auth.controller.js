import authService from "../services/auth.service.js";
import auditLog from "../services/auditLog.service.js";
import {
  setAuthCookies,
  clearAuthCookies,
  verifyAccessToken,
  verifyRefreshToken,
  hashRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  invalidateAllUserSessions,
  getDeviceFingerprint,
  storeRefreshToken,
} from "../utils/tokens.js";
import prisma from "../config/prisma.js";

const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    
    // Set httpOnly cookies for same-origin deployments
    setAuthCookies(res, result.accessToken, result.refreshToken);
    
    // ALSO return tokens in response body for cross-origin deployments
    res.status(201).json({ 
      status: "success", 
      data: { 
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken
      } 
    });
  } catch (error) { 
    next(error); 
  }
};

const login = async (req, res, next) => {
  let username; // Declare at function scope for error handling
  
  try {
    username = req.body?.username;
    const password = req.body?.password;
    const deviceInfo = getDeviceFingerprint(req);
    
    const result = await authService.login(username, password, deviceInfo);
    
    // Audit log - Successful login
    await auditLog.logLoginSuccess(req, result.user);
    
    // Set httpOnly cookies for same-origin deployments
    setAuthCookies(res, result.accessToken, result.refreshToken);
    
    // ALSO return tokens in response body for cross-origin deployments (Vercel + Render)
    // Frontend will use Bearer token strategy when cookies don't work
    res.status(200).json({ 
      status: "success", 
      data: { 
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken
      } 
    });
  } catch (error) {
    // Audit log - Failed login attempt
    if (username) {
      await auditLog.logLoginFailure(req, username, error.message);
    }
    
    next(error); 
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id);
    res.status(200).json({ status: "success", data: user });
  } catch (error) { 
    next(error); 
  }
};

const refresh = async (req, res, next) => {
  try {
    // Try to get refresh token from cookie first, then from body (for cross-origin)
    let refreshToken = req.cookies?.refreshToken;
    
    if (!refreshToken && req.body?.refreshToken) {
      refreshToken = req.body.refreshToken;
    }
    
    if (!refreshToken) {
      return res.status(401).json({ 
        status: "error", 
        message: "Refresh token required" 
      });
    }
    
    // Hash the token to look it up in database
    const tokenHash = await hashRefreshToken(refreshToken);
    
    // Find token in database
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { 
        user: {
          select: {
            id: true,
            role: true,
            schoolId: true,
            tokenVersion: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
          }
        }
      },
    });
    
    if (!storedToken) {
      // Token not found - possible reuse attack
      // Clear cookies and return error
      clearAuthCookies(res);
      return res.status(401).json({ 
        status: "error", 
        message: "Invalid refresh token" 
      });
    }
    
    // Check if token expired
    if (new Date() > storedToken.expiresAt) {
      await revokeRefreshToken(tokenHash);
      clearAuthCookies(res);
      return res.status(401).json({ 
        status: "error", 
        message: "Refresh token expired" 
      });
    }
    
    // Check token version (for session invalidation)
    const user = storedToken.user;
    
    // Try to verify existing access token to check version
    let accessTokenPayload = null;
    try {
      const existingAccessToken = req.cookies?.accessToken || req.headers.authorization?.slice(7);
      if (existingAccessToken) {
        accessTokenPayload = verifyAccessToken(existingAccessToken);
      }
    } catch {
      // Access token invalid/expired - that's why we're refreshing
      accessTokenPayload = null;
    }
    
    if (accessTokenPayload && accessTokenPayload.tokenVersion !== user.tokenVersion) {
      // Token version mismatch - all sessions invalidated
      await revokeAllUserTokens(user.id);
      clearAuthCookies(res);
      return res.status(401).json({ 
        status: "error", 
        message: "Session invalidated" 
      });
    }
    
    // Revoke old refresh token (one-time use)
    await revokeRefreshToken(tokenHash);
    
    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken();
    const newRefreshTokenHash = await hashRefreshToken(newRefreshToken);
    
    // Store new refresh token
    const deviceInfo = getDeviceFingerprint(req);
    await storeRefreshToken(user.id, newRefreshTokenHash, deviceInfo);
    
    // Set new cookies (for same-origin deployments)
    setAuthCookies(res, newAccessToken, newRefreshToken);
    
    // ALSO return tokens in response body for cross-origin deployments
    res.status(200).json({ 
      status: "success", 
      message: "Token refreshed",
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) { 
    clearAuthCookies(res);
    next(error); 
  }
};

const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    
    if (refreshToken) {
      // Revoke refresh token
      const tokenHash = await hashRefreshToken(refreshToken);
      await revokeRefreshToken(tokenHash);
    }
    
    // Audit log - Logout
    if (req.user) {
      await auditLog.logUserLogout(req, req.user);
    }
    
    // Clear cookies
    clearAuthCookies(res);
    
    res.status(200).json({ 
      status: "success", 
      message: "Logged out successfully" 
    });
  } catch (error) { 
    // Always clear cookies even if revocation fails
    clearAuthCookies(res);
    next(error); 
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    await authService.changePassword(req.user.id, currentPassword, newPassword);
    
    // Audit log - Password change
    await auditLog.logUserPasswordChange(req, req.user);
    
    // Invalidate all user sessions on password change
    await invalidateAllUserSessions(req.user.id);
    
    // Clear current user's cookies
    clearAuthCookies(res);
    
    res.status(200).json({ 
      status: "success", 
      message: "Password changed successfully. Please log in again." 
    });
  } catch (error) { 
    next(error); 
  }
};

const forceChangePassword = async (req, res, next) => {
  try {
    const { newPassword, confirmPassword } = req.body ?? {};
    
    // Check if user actually needs to change password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { mustChangePassword: true }
    });
    
    if (!user || !user.mustChangePassword) {
      return res.status(400).json({
        status: "error",
        message: "Password change not required"
      });
    }
    
    await authService.forceChangePassword(req.user.id, newPassword, confirmPassword);
    
    // Invalidate all user sessions on password change
    await invalidateAllUserSessions(req.user.id);
    
    // Clear current user's cookies
    clearAuthCookies(res);
    
    res.status(200).json({ 
      status: "success", 
      message: "Password changed successfully. Please log in again with your new password." 
    });
  } catch (error) { 
    next(error); 
  }
};

const requestPasswordReset = async (req, res, next) => {
  try {
    const { identifier } = req.body ?? {};
    const result = await authService.requestPasswordReset(identifier);
    
    // Audit log - Password reset request (only if user found)
    if (result?.userId) {
      await auditLog.logUserPasswordResetRequest(req, result.userId, identifier);
    }
    
    // Always return success for security (don't reveal if user exists)
    res.status(200).json({ 
      status: "success", 
      message: "If an account exists with that email or username, you will receive password reset instructions.",
      data: result
    });
  } catch (error) { 
    next(error); 
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword, confirmPassword } = req.body ?? {};
    const result = await authService.resetPassword(token, newPassword, confirmPassword);
    
    // Audit log - Password reset completion
    if (result?.userId) {
      const mockReq = { ...req, user: { id: result.userId } };
      await auditLog.logUserPasswordReset(mockReq);
    }
    
    res.status(200).json({ 
      status: "success", 
      message: "Password reset successfully. You can now log in with your new password." 
    });
  } catch (error) { 
    next(error); 
  }
};

export default { register, login, getMe, refresh, logout, changePassword, forceChangePassword, requestPasswordReset, resetPassword };
