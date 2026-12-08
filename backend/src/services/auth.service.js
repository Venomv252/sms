import bcrypt from "bcrypt";
import crypto from "crypto";
import prisma from "../config/prisma.js";
import config from "../config/config.js";
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  storeRefreshToken,
  getDeviceFingerprint,
} from "../utils/tokens.js";

const fail = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const normalizeUsername = (value) =>
  String(value ?? "").trim().toLowerCase();

const safeUserSelect = {
  id: true,
  email: true,
  username: true,
  role: true,
  schoolId: true,
  firstName: true,
  lastName: true,
  tokenVersion: true,
  mustChangePassword: true,
  lastPasswordChange: true,
  createdAt: true,
};

async function register(input = {}) {
  const {
    email, username, password, role, firstName, lastName,
    rollNumber, grade, section, admissionNumber, dateOfBirth,
    address, phoneNumber, parentName, parentEmail, parentPhone, bloodGroup,
  } = input;

  if (!email || !password || !firstName || !lastName || !rollNumber ||
      !grade || !section || !admissionNumber || !dateOfBirth) {
    throw fail("Required account and student details are missing", 400);
  }
  if (role && role !== "STUDENT") {
    throw fail("Public registration is only available for students", 403);
  }
  if (typeof password !== "string" || password.length < 10 || password.length > 72) {
    throw fail("Password must be between 10 and 72 characters", 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedUsername = normalizeUsername(username || normalizedEmail.split("@")[0]);
  if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(normalizedUsername)) {
    throw fail("Username must be 3–30 characters and use letters, numbers, dots, underscores or hyphens", 400);
  }

  const dob = new Date(dateOfBirth);
  if (!Number.isFinite(dob.getTime()) || dob > new Date()) {
    throw fail("Invalid date of birth", 400);
  }

  const passwordHash = await bcrypt.hash(password, config.bcrypt.saltRounds);
  try {
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        username: normalizedUsername,
        password: passwordHash,
        role: "STUDENT",
        firstName: String(firstName).trim(),
        lastName: String(lastName).trim(),
        student: {
          create: {
            rollNumber, grade, section, admissionNumber, dateOfBirth: dob,
            address, phoneNumber, parentName, parentEmail, parentPhone, bloodGroup,
          },
        },
      },
      select: { ...safeUserSelect, student: true },
    });
    
    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();
    const refreshTokenHash = await hashRefreshToken(refreshToken);
    
    // Store refresh token in database
    await storeRefreshToken(user.id, refreshTokenHash);
    
    return { user, accessToken, refreshToken };
  } catch (error) {
    if (error.code === "P2002") {
      throw fail("Username, email, roll number, or admission number already exists", 409);
    }
    throw error;
  }
}

async function login(username, password, deviceInfo = null) {
  const normalizedUsername = normalizeUsername(username);
  if (!normalizedUsername || typeof password !== "string" || !password) {
    throw fail("Username and password are required", 400);
  }
  if (normalizedUsername.length > 30 || password.length > 72) {
    throw fail("Invalid username or password", 401);
  }

  const user = await prisma.user.findUnique({
    where: { username: normalizedUsername },
    include: { 
      school: {
        select: {
          id: true,
          name: true,
          code: true,
          address: true,
        }
      },
      student: true, 
      teacher: true, 
      ownedSchools: { include: { school: true } } 
    },
  });

  // Use the same public error for unknown usernames and incorrect passwords.
  const passwordMatches = user
    ? await bcrypt.compare(password, user.password)
    : await bcrypt.compare(password, config.auth.dummyPasswordHash);

  if (!user || !passwordMatches) {
    throw fail("Invalid username or password", 401);
  }

  const { password: _password, ...safeUser } = user;
  
  // Generate tokens
  const accessToken = generateAccessToken(safeUser);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = await hashRefreshToken(refreshToken);
  
  // Store refresh token in database
  await storeRefreshToken(safeUser.id, refreshTokenHash, deviceInfo);
  
  return { user: safeUser, accessToken, refreshToken };
}

async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...safeUserSelect,
      school: {
        select: {
          id: true,
          name: true,
          code: true,
          address: true,
        }
      },
      student: true,
      teacher: { include: { subjects: true } },
    },
  });
  if (!user) throw fail("User not found", 404);
  return user;
}

async function changePassword(userId, currentPassword, newPassword) {
  if (!currentPassword || !newPassword) {
    throw fail("Both current and new passwords are required", 400);
  }
  
  // Password strength validation
  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
    throw fail("New password must be between 8 and 72 characters", 400);
  }
  
  // Check for uppercase, lowercase, and number
  if (!/[A-Z]/.test(newPassword)) {
    throw fail("Password must contain at least one uppercase letter", 400);
  }
  if (!/[a-z]/.test(newPassword)) {
    throw fail("Password must contain at least one lowercase letter", 400);
  }
  if (!/[0-9]/.test(newPassword)) {
    throw fail("Password must contain at least one number", 400);
  }
  
  if (currentPassword === newPassword) {
    throw fail("New password must be different from current password", 400);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw fail("User not found", 404);
  
  // Verify current password
  const currentPasswordMatches = await bcrypt.compare(currentPassword, user.password);
  if (!currentPasswordMatches) {
    throw fail("Current password is incorrect", 401);
  }

  // Hash new password and update with additional fields
  const newPasswordHash = await bcrypt.hash(newPassword, config.bcrypt.saltRounds);
  
  await prisma.user.update({
    where: { id: userId },
    data: { 
      password: newPasswordHash,
      mustChangePassword: false, // Clear mandatory password change flag
      lastPasswordChange: new Date(),
      tokenVersion: { increment: 1 }, // Invalidate all existing sessions
    },
  });
  
  return true;
}

/**
 * Force change password (used when mustChangePassword flag is true)
 * Does not require current password
 */
async function forceChangePassword(userId, newPassword, confirmPassword) {
  if (!newPassword || !confirmPassword) {
    throw fail("New password and confirmation are required", 400);
  }
  
  if (newPassword !== confirmPassword) {
    throw fail("Passwords do not match", 400);
  }
  
  // Password strength validation
  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
    throw fail("Password must be between 8 and 72 characters", 400);
  }
  
  // Check for uppercase, lowercase, and number
  if (!/[A-Z]/.test(newPassword)) {
    throw fail("Password must contain at least one uppercase letter", 400);
  }
  if (!/[a-z]/.test(newPassword)) {
    throw fail("Password must contain at least one lowercase letter", 400);
  }
  if (!/[0-9]/.test(newPassword)) {
    throw fail("Password must contain at least one number", 400);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw fail("User not found", 404);
  
  if (!user.mustChangePassword) {
    throw fail("Password change not required", 400);
  }

  // Hash new password and update
  const newPasswordHash = await bcrypt.hash(newPassword, config.bcrypt.saltRounds);
  
  await prisma.user.update({
    where: { id: userId },
    data: { 
      password: newPasswordHash,
      mustChangePassword: false,
      lastPasswordChange: new Date(),
      tokenVersion: { increment: 1 }, // Invalidate all existing sessions
    },
  });
  
  return true;
}

export default { register, login, getMe, changePassword, forceChangePassword, requestPasswordReset, resetPassword };

/**
 * Request password reset - generates a reset token and stores it
 * @param {string} identifier - email or username
 */
async function requestPasswordReset(identifier) {
  if (!identifier) {
    throw fail("Email or username is required", 400);
  }

  const normalizedIdentifier = String(identifier).trim().toLowerCase();
  
  // Find user by email or username
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: normalizedIdentifier },
        { username: normalizedIdentifier },
      ],
    },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true,
    },
  });

  // For security, don't reveal if user exists or not
  // Always return success but only send email if user exists
  if (!user) {
    // Simulate processing time to prevent timing attacks
    await new Promise(resolve => setTimeout(resolve, 300));
    return { success: true };
  }

  // Generate reset token (cryptographically secure random string)
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expiration to 1 hour from now
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  // Store reset token in database
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: resetTokenHash,
      expiresAt,
    },
  });

  // In production, you would send an email here
  // For now, we'll log it (in development) or return it
  console.log('Password Reset Token for', user.email, ':', resetToken);
  console.log('Reset URL:', `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`);

  // TODO: Implement email sending
  // await sendPasswordResetEmail(user.email, resetToken);

  return { 
    success: true,
    userId: user.id, // Return userId for audit logging
    // In development, return the token for testing
    ...(process.env.NODE_ENV === 'development' ? { resetToken } : {}),
  };
}

/**
 * Reset password using reset token
 * @param {string} token - reset token from email
 * @param {string} newPassword - new password
 * @param {string} confirmPassword - password confirmation
 */
async function resetPassword(token, newPassword, confirmPassword) {
  if (!token || !newPassword || !confirmPassword) {
    throw fail("Token, new password, and confirmation are required", 400);
  }

  if (newPassword !== confirmPassword) {
    throw fail("Passwords do not match", 400);
  }

  // Password strength validation
  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
    throw fail("Password must be between 8 and 72 characters", 400);
  }

  if (!/[A-Z]/.test(newPassword)) {
    throw fail("Password must contain at least one uppercase letter", 400);
  }
  if (!/[a-z]/.test(newPassword)) {
    throw fail("Password must contain at least one lowercase letter", 400);
  }
  if (!/[0-9]/.test(newPassword)) {
    throw fail("Password must contain at least one number", 400);
  }

  // Hash the token to look it up
  const tokenHash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  // Find the reset token
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!resetToken) {
    throw fail("Invalid or expired reset token", 400);
  }

  // Check if token has expired
  if (new Date() > resetToken.expiresAt) {
    // Delete expired token
    await prisma.passwordResetToken.delete({
      where: { tokenHash },
    });
    throw fail("Reset token has expired. Please request a new password reset.", 400);
  }

  // Hash new password
  const passwordHash = await bcrypt.hash(newPassword, config.bcrypt.saltRounds);

  // Update user password and increment token version (invalidate all sessions)
  await prisma.user.update({
    where: { id: resetToken.userId },
    data: {
      password: passwordHash,
      mustChangePassword: false,
      lastPasswordChange: new Date(),
      tokenVersion: { increment: 1 },
    },
  });

  // Delete the used reset token
  await prisma.passwordResetToken.delete({
    where: { tokenHash },
  });

  // Delete all user's refresh tokens (logout from all devices)
  await prisma.refreshToken.deleteMany({
    where: { userId: resetToken.userId },
  });

  return { success: true, userId: resetToken.userId }; // Return userId for audit logging
}
