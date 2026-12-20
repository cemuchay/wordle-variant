import { describe, it, expect } from "vitest";
import {
  deriveMaskedUserId,
  encryptEngagementJson,
  decryptEngagementJson,
} from "../../supabase/functions/_shared/engagementCrypto";

describe("Variant Pulse Encryption & Cross-Device ID Masking", () => {
  const PEPPER = "test-pepper-secret-256bit";
  const ENC_KEY = "test-master-encryption-secret-256bit";

  it("derives deterministic, irreversible, cross-device identical masked IDs", async () => {
    const rawUuid = "550e8400-e29b-41d4-a716-446655440000";
    const idPhone = await deriveMaskedUserId(rawUuid, PEPPER);
    const idDesktop = await deriveMaskedUserId(rawUuid.toUpperCase(), PEPPER);
    const otherUser = await deriveMaskedUserId("550e8400-e29b-41d4-a716-446655440001", PEPPER);

    expect(idPhone).toMatch(/^usr_[0-9a-f]{32}$/);
    expect(idPhone).toBe(idDesktop);
    expect(idPhone).not.toBe(otherUser);
    expect(idPhone).not.toContain("550e8400");
  });

  it("encrypts and decrypts behavioral payloads via AES-256-GCM with unique IVs", async () => {
    const maskedId = await deriveMaskedUserId("user-abc-123", PEPPER);
    const payload = {
      archetype: "strategist",
      modeCounts: { main_daily: 12, wordgrid: 8, wordup: 4 },
      hourHistogram: [0, 0, 0, 0, 0, 0, 0, 0, 5, 2],
    };

    const cipher1 = await encryptEngagementJson(payload, ENC_KEY, maskedId);
    const cipher2 = await encryptEngagementJson(payload, ENC_KEY, maskedId);

    // Same plaintext must produce distinct ciphertexts due to random 96-bit IVs
    expect(cipher1).not.toBe(cipher2);
    expect(cipher1.startsWith("v1:")).toBe(true);
    expect(cipher1).not.toContain("strategist");
    expect(cipher1).not.toContain("wordgrid");

    const decrypted = await decryptEngagementJson<typeof payload>(cipher1, ENC_KEY, maskedId);
    expect(decrypted).toEqual(payload);
  });

  it("rejects tampered ciphertexts or cross-user AAD mismatches", async () => {
    const maskedA = await deriveMaskedUserId("user-a", PEPPER);
    const maskedB = await deriveMaskedUserId("user-b", PEPPER);
    const cipherA = await encryptEngagementJson({ secret: 42 }, ENC_KEY, maskedA);

    // Attempting to decrypt User A's row under User B's masked ID must fail AAD + key check
    await expect(decryptEngagementJson(cipherA, ENC_KEY, maskedB)).rejects.toThrow();

    // Tampering with ciphertext must fail GCM authentication tag check
    const [ver, iv, ct] = cipherA.split(":");
    const tampered = `${ver}:${iv}:${ct.slice(0, -2)}AA`;
    await expect(decryptEngagementJson(tampered, ENC_KEY, maskedA)).rejects.toThrow();
  });
});
