import jwt from "jsonwebtoken";

const SECRET = process.env.SESSION_SECRET ?? "dev-fallback-secret";

export interface JwtPayload {
  userId: number;
  email: string;
  name: string;
}

export function signToken(payload: JwtPayload, rememberMe = false): string {
  return jwt.sign(payload, SECRET, { expiresIn: rememberMe ? "30d" : "7d" });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, SECRET) as JwtPayload;
  } catch {
    return null;
  }
}
