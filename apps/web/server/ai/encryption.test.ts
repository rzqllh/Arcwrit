import { describe, expect, it } from "vitest";
import { decryptApiKey, encryptApiKey } from "./encryption";

describe("BYOK AES-256-GCM Encryption Service", () => {
  const MASTER_SECRET = "super-secret-test-master-key-32-chars-long!";
  const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
  const OTHER_USER_ID = "371a583a-92ca-45d7-a1ab-e1bb9cb92066";
  const PROVIDER = "gemini";
  const PLAIN_KEY = "AIzaSyD-sample-gemini-key-12345678";

  it("encrypts and decrypts API key accurately", async () => {
    const encrypted = await encryptApiKey(
      PLAIN_KEY,
      USER_ID,
      PROVIDER,
      MASTER_SECRET,
    );

    expect(encrypted.ciphertext).toBeDefined();
    expect(encrypted.iv).toBeDefined();
    expect(encrypted.lastFour).toBe("5678");
    expect(encrypted.keyVersion).toBe(1);

    const decrypted = await decryptApiKey(
      encrypted,
      USER_ID,
      PROVIDER,
      MASTER_SECRET,
    );

    expect(decrypted).toBe(PLAIN_KEY);
  });

  it("generates unique IV for each encryption of the same key", async () => {
    const enc1 = await encryptApiKey(PLAIN_KEY, USER_ID, PROVIDER, MASTER_SECRET);
    const enc2 = await encryptApiKey(PLAIN_KEY, USER_ID, PROVIDER, MASTER_SECRET);

    expect(enc1.iv).not.toBe(enc2.iv);
    expect(enc1.ciphertext).not.toBe(enc2.ciphertext);
  });

  it("fails decryption if user ID does not match AAD", async () => {
    const encrypted = await encryptApiKey(
      PLAIN_KEY,
      USER_ID,
      PROVIDER,
      MASTER_SECRET,
    );

    await expect(
      decryptApiKey(encrypted, OTHER_USER_ID, PROVIDER, MASTER_SECRET),
    ).rejects.toThrow(/Gagal mendekripsi/);
  });

  it("fails decryption if provider does not match AAD", async () => {
    const encrypted = await encryptApiKey(
      PLAIN_KEY,
      USER_ID,
      PROVIDER,
      MASTER_SECRET,
    );

    await expect(
      decryptApiKey(encrypted, USER_ID, "openai", MASTER_SECRET),
    ).rejects.toThrow(/Gagal mendekripsi/);
  });

  it("fails decryption if ciphertext is tampered", async () => {
    const encrypted = await encryptApiKey(
      PLAIN_KEY,
      USER_ID,
      PROVIDER,
      MASTER_SECRET,
    );

    const tamperedCiphertext = "AAAA" + encrypted.ciphertext.slice(4);

    await expect(
      decryptApiKey(
        { ciphertext: tamperedCiphertext, iv: encrypted.iv },
        USER_ID,
        PROVIDER,
        MASTER_SECRET,
      ),
    ).rejects.toThrow(/Gagal mendekripsi/);
  });
});
