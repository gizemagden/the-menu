import bcrypt from "bcrypt";
import { User } from "../models/user.model.js";
import { getAuthConfig } from "../config/auth.js";
import { signAccessToken } from "../utils/jwt.js";
import {
  issueRefreshToken,
  rotateRefreshTokenDetailed,
  revokeFamilyByToken,
} from "../services/refreshToken.service.js";
import { toPublicUser } from "./user.controller.js";

const REFRESH_COOKIE = "refresh_token";

// Compared against for unknown emails so response time does not reveal
// which emails are registered. Same cost as the user model's hash.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing-only", 10);

const INVALID_CREDENTIALS = { message: "Invalid credentials." };
const INVALID_SESSION = { message: "Invalid or expired session." };
const SERVER_ERROR = { message: "Internal server error." };

export const refreshCookieOptions = () => {
  const { isProduction, refreshTtlMs } = getAuthConfig();
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/api/v1/auth",
    maxAge: refreshTtlMs,
  };
};

const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions());

// Express 5 ignores maxAge/expires in clearCookie, so the same options are safe.
const clearRefreshCookie = (res) =>
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());

// For catch blocks: clearing needs the config, which may itself be what failed.
const tryClearRefreshCookie = (res) => {
  try {
    clearRefreshCookie(res);
  } catch {
    // Already answering 500; nothing more to do.
  }
};

const readRefreshCookie = (req) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  return typeof token === "string" && token.length > 0 ? token : null;
};

const isNonEmptyString = (value) => typeof value === "string" && value.length > 0;

export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    // Reject before any query: a non-string email could be a Mongo operator.
    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(401).json(INVALID_CREDENTIALS);
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const passwordMatches = await bcrypt.compare(
      password,
      user ? user.password : DUMMY_HASH,
    );
    if (!user || !passwordMatches) {
      return res.status(401).json(INVALID_CREDENTIALS);
    }

    const userId = String(user._id);
    const accessToken = await signAccessToken(userId);
    const { token } = await issueRefreshToken(userId);

    setRefreshCookie(res, token);
    return res.status(200).json({
      message: "Login successful.",
      user: toPublicUser(user),
      accessToken,
    });
  } catch (error) {
    console.error("login failed:", error);
    return res.status(500).json(SERVER_ERROR);
  }
};

export const refresh = async (req, res) => {
  try {
    const presented = readRefreshCookie(req);
    if (!presented) {
      clearRefreshCookie(res);
      return res.status(401).json(INVALID_SESSION);
    }

    const rotated = await rotateRefreshTokenDetailed(presented);
    if (rotated.status === "grace") {
      // Lost a race with another tab using the same cookie. The winner's
      // Set-Cookie may already have replaced it, so leave the cookie alone.
      return res.status(401).json(INVALID_SESSION);
    }
    if (rotated.status !== "ok") {
      clearRefreshCookie(res);
      return res.status(401).json(INVALID_SESSION);
    }

    const user = await User.findById(rotated.userId);
    if (!user) {
      await revokeFamilyByToken(rotated.token);
      clearRefreshCookie(res);
      return res.status(401).json(INVALID_SESSION);
    }

    const accessToken = await signAccessToken(String(user._id));
    setRefreshCookie(res, rotated.token);
    return res.status(200).json({ accessToken, user: toPublicUser(user) });
  } catch (error) {
    console.error("refresh failed:", error);
    tryClearRefreshCookie(res);
    return res.status(500).json(SERVER_ERROR);
  }
};

export const logout = async (req, res) => {
  try {
    const presented = readRefreshCookie(req);
    if (presented) await revokeFamilyByToken(presented);
    clearRefreshCookie(res);
    return res.status(200).json({ message: "Logged out." });
  } catch (error) {
    console.error("logout failed:", error);
    tryClearRefreshCookie(res);
    return res.status(500).json(SERVER_ERROR);
  }
};
