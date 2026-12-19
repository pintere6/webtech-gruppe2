// https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest
export async function hashTextSha256(text :string) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hash = await window.crypto.subtle.digest("SHA-256", data);
  
  return Array.from(new Uint8Array(hash))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}