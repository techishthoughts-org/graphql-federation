import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import { db } from "../database/index.js";
import { refreshTokens } from "../database/schema.js";
import { eq, and, gt } from "drizzle-orm";

const SALT_ROUNDS = 12;
const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET environment variable is required");
  return secret;
}

function getJwtRefreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET environment variable is required");
  return secret;
}

export interface TokenUser {
  id: string;
  email: string;
  role: string;
}

export interface TokenPayload {
  sub: string;
  email: string;
  role: string;
  type: "access" | "refresh";
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

export function generateAccessToken(user: TokenUser): string {
  const payload: Omit<TokenPayload, "sub"> & { sub?: string } = {
    email: user.email,
    role: user.role,
    type: "access",
  };
  return jwt.sign(payload, getJwtSecret(), {
    subject: user.id,
    expiresIn: ACCESS_TOKEN_EXPIRY,
  });
}

export async function generateRefreshToken(user: TokenUser): Promise<string> {
  const token = crypto.randomBytes(48).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  // Encode user info + random token together
  return jwt.sign({ sub: user.id, tokenHash, type: "refresh" }, getJwtRefreshSecret(), {
    expiresIn: "7d",
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload & TokenPayload;
  return {
    sub: decoded.sub as string,
    email: decoded.email,
    role: decoded.role,
    type: "access",
  };
}

export async function verifyRefreshToken(
  token: string
): Promise<{ userId: string } | null> {
  try {
    const decoded = jwt.verify(token, getJwtRefreshSecret()) as jwt.JwtPayload & {
      sub: string;
      tokenHash: string;
    };

    const stored = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.userId, decoded.sub),
          eq(refreshTokens.tokenHash, decoded.tokenHash),
          gt(refreshTokens.expiresAt, new Date())
        )
      )
      .limit(1);

    if (stored.length === 0) return null;

    // Delete used refresh token (rotation)
    await db.delete(refreshTokens).where(eq(refreshTokens.id, stored[0].id));

    return { userId: decoded.sub };
  } catch {
    return null;
  }
}
