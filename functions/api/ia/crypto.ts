/**
 * Criptografia das chaves de IA (Parte 7) — docs/SEGURANCA.md, seção 6.
 *
 * AES-GCM via WebCrypto nos workers da Cloudflare: cifra autenticada que
 * entrega confidencialidade e integridade na mesma operação. A `MASTER_KEY`
 * é o segredo do servidor (nunca prefixo VITE_, nunca no Git, nunca em log);
 * a derivação da chave simétrica usa SHA-256 do segredo, mantendo suporte a
 * segredos de comprimento arbitrário.
 *
 * Fluxo: o texto cifrado e o IV (nonce) são os ÚNICOS dados persistidos no
 * banco; a decifragem acontece apenas em memória, dentro da Function, no
 * momento da chamada à IA.
 */

const IV_BYTES = 12;

function bytesParaBase64(bytes: Uint8Array): string {
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario);
}

function base64ParaBytes(base64: string): Uint8Array {
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function chaveSimetrica(masterKey: string): Promise<CryptoKey> {
  const material = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(masterKey),
  );
  return crypto.subtle.importKey("raw", material, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

/** Exige a MASTER_KEY configurada como segredo na Cloudflare Pages. */
export function masterKeyOuErro(masterKey: string | undefined): string {
  const chave = masterKey?.trim();
  if (!chave) {
    throw new Error("MASTER_KEY não configurada no servidor.");
  }
  return chave;
}

/** Cifra a chave de IA do usuário (retorna cifra e IV em base64). */
export async function cifrarChave(
  chavePlana: string,
  masterKey: string,
): Promise<{ cipherB64: string; ivB64: string }> {
  const chave = await chaveSimetrica(masterKey);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cifrado = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    chave,
    new TextEncoder().encode(chavePlana),
  );
  return {
    cipherB64: bytesParaBase64(new Uint8Array(cifrado)),
    ivB64: bytesParaBase64(iv),
  };
}

/** Decifra APENAS em memória, dentro da Function (nunca retorna ao cliente). */
export async function decifrarChave(
  cipherB64: string,
  ivB64: string,
  masterKey: string,
): Promise<string> {
  const chave = await chaveSimetrica(masterKey);
  const plano = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ParaBytes(ivB64) },
    chave,
    base64ParaBytes(cipherB64),
  );
  return new TextDecoder().decode(plano);
}
