/**
 * Shared WebCrypto utilities for Variant Pulse (works in Deno Edge Functions & Node/Vitest).
 *
 * - Deterministic HMAC-SHA256 user ID masking (cross-device uniform, irreversible, zero raw UUIDs stored).
 * - HKDF-SHA256 + AES-256-GCM authenticated encryption bound via AAD to (maskedUserId, keyVersion).
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derives a deterministic, irreversible, cross-device masked ID from a Supabase user UUID.
 * Format: "usr_<32 hex chars>" (128-bit truncated HMAC-SHA256).
 */
export async function deriveMaskedUserId(userId: string, maskPepper: string): Promise<string> {
  const normalizedUser = userId.trim().toLowerCase();
  if (!normalizedUser || !maskPepper) {
    throw new Error("Both userId and maskPepper are required to derive maskedUserId");
  }

  const hmacKey = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(maskPepper),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign("HMAC", hmacKey, textEncoder.encode(normalizedUser));
  const hex = bytesToHex(new Uint8Array(signature));
  return `usr_${hex.slice(0, 32)}`;
}

async function deriveProfileAesKey(
  masterSecret: string,
  maskedUserId: string,
  keyVersion: number,
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(masterSecret),
    "HKDF",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: textEncoder.encode(maskedUserId),
      info: textEncoder.encode(`variant-pulse-aes-gcm-v${keyVersion}`),
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypts a JSON-serializable payload with AES-256-GCM + AAD bound to maskedUserId.
 * Envelope format: "v<keyVersion>:<base64_iv>:<base64_ciphertext_and_tag>"
 */
export async function encryptEngagementJson<T>(
  data: T,
  masterSecret: string,
  maskedUserId: string,
  keyVersion = 1,
): Promise<string> {
  if (!masterSecret || !maskedUserId) {
    throw new Error("masterSecret and maskedUserId are required for encryption");
  }

  const aesKey = await deriveProfileAesKey(masterSecret, maskedUserId, keyVersion);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = textEncoder.encode(JSON.stringify(data));
  const aad = textEncoder.encode(`${maskedUserId}:v${keyVersion}`);

  const encrypted = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
    },
    aesKey,
    plaintext,
  );

  return `v${keyVersion}:${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(encrypted))}`;
}

/**
 * Decrypts and verifies an AES-256-GCM envelope produced by encryptEngagementJson.
 */
export async function decryptEngagementJson<T>(
  envelope: string,
  masterSecret: string,
  maskedUserId: string,
): Promise<T> {
  const parts = envelope.split(":");
  if (parts.length !== 3 || !parts[0].startsWith("v")) {
    throw new Error("Invalid encrypted engagement envelope format");
  }

  const keyVersion = Number(parts[0].slice(1));
  if (!Number.isInteger(keyVersion) || keyVersion < 1) {
    throw new Error("Unsupported engagement encryption key version");
  }

  const iv = base64ToBytes(parts[1]);
  const ciphertext = base64ToBytes(parts[2]);
  const aesKey = await deriveProfileAesKey(masterSecret, maskedUserId, keyVersion);
  const aad = textEncoder.encode(`${maskedUserId}:v${keyVersion}`);

  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
    },
    aesKey,
    ciphertext,
  );

  return JSON.parse(textDecoder.decode(decrypted)) as T;
}
