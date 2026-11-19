import { SignJWT, jwtVerify } from "jose";
import { getAuthConfig } from "../config/auth.js";

export async function signAccessToken(userId) {
  const { accessSecret, issuer, audience, accessTtlSeconds } = getAuthConfig();
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(`${accessTtlSeconds}s`)
    .sign(accessSecret);
}

export async function verifyAccessToken(token) {
  const { accessSecret, issuer, audience } = getAuthConfig();
  const { payload } = await jwtVerify(token, accessSecret, {
    algorithms: ["HS256"],
    issuer,
    audience,
    requiredClaims: ["sub", "exp", "iat"],
  });
  return payload;
}
