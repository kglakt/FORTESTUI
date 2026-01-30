import jwt from "jsonwebtoken";
import { env } from "../env.js";

export type JwtPayload = {
    sub: string;
    username: string;
    role: string;
};

export function signAccessToken(payload: JwtPayload): string {
    const ttlSeconds = env.ACCESS_TOKEN_TTL_MINUTES * 60;
    return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: ttlSeconds });
}

export function signRefreshToken(payload: JwtPayload): string {
    const ttlSeconds = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;
    return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: ttlSeconds });
}

export function verifyAccessToken(token: string): JwtPayload {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
}

export function verifyRefreshToken(token: string): JwtPayload {
    return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
}
