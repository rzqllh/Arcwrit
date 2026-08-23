export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  authTag?: string;
  keyVersion: number;
  lastFour: string;
}

const DEFAULT_KEY_VERSION = 1;

/**
 * Derives a 256-bit CryptoKey from a secret passphrase using SHA-256.
 */
async function getCryptoKey(masterSecret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const secretBytes = encoder.encode(masterSecret);
  const keyHash = await crypto.subtle.digest("SHA-256", secretBytes);

  return crypto.subtle.importKey(
    "raw",
    keyHash,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/**
 * Creates Additional Authenticated Data (AAD) string binding the ciphertext
 * to the specific user ID and provider.
 */
function createAad(userId: string, provider: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(`rangkai:credential:${userId}:${provider}`);
}

/**
 * Encrypts a plaintext API key using AES-256-GCM with authenticated additional data.
 */
export async function encryptApiKey(
  plainKey: string,
  userId: string,
  provider: string,
  masterSecret: string,
  keyVersion = DEFAULT_KEY_VERSION,
): Promise<EncryptedPayload> {
  if (!plainKey || plainKey.trim().length < 8) {
    throw new Error("Kunci API terlalu pendek atau tidak valid.");
  }

  const cleanKey = plainKey.trim();
  const lastFour = cleanKey.slice(-4);

  const cryptoKey = await getCryptoKey(masterSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = createAad(userId, provider);
  const encoder = new TextEncoder();
  const plaintextBytes = encoder.encode(cleanKey);

  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad as unknown as BufferSource,
    },
    cryptoKey,
    plaintextBytes,
  );

  const ciphertextBase64 = btoa(
    String.fromCharCode(...new Uint8Array(encryptedBuffer)),
  );
  const ivBase64 = btoa(String.fromCharCode(...iv));

  return {
    ciphertext: ciphertextBase64,
    iv: ivBase64,
    keyVersion,
    lastFour,
  };
}

/**
 * Decrypts an encrypted API key using AES-256-GCM with verified authenticated additional data.
 */
export async function decryptApiKey(
  encrypted: { ciphertext: string; iv: string },
  userId: string,
  provider: string,
  masterSecret: string,
): Promise<string> {
  const cryptoKey = await getCryptoKey(masterSecret);
  const ivBytes = new Uint8Array(
    atob(encrypted.iv)
      .split("")
      .map((c) => c.charCodeAt(0)),
  );
  const ciphertextBytes = new Uint8Array(
    atob(encrypted.ciphertext)
      .split("")
      .map((c) => c.charCodeAt(0)),
  );
  const aad = createAad(userId, provider);

  try {
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: ivBytes,
        additionalData: aad as unknown as BufferSource,
      },
      cryptoKey,
      ciphertextBytes,
    );

    const decoder = new TextDecoder();
    return decoder.decode(decryptedBuffer);
  } catch {
    throw new Error(
      "Gagal mendekripsi kunci API. Data korup atau autentikasi konteks gagal.",
    );
  }
}
