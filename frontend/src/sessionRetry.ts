// Wait before retrying a refresh that got 401. Another tab may have just
// rotated the shared refresh cookie; its Set-Cookie lands shortly after.
// Used by the mid-session refresh in api.ts and the restore retry in auth.tsx.
export const SESSION_REFRESH_RETRY_MS = 300;
