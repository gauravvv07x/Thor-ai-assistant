export async function hashPin(pin: string) {
  if (typeof crypto === "undefined" || !crypto.subtle) return `plain:${pin}`;
  const data = new TextEncoder().encode(`nova:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPin(pin: string, stored: string | null) {
  if (!stored) return false;
  const hash = await hashPin(pin);
  return hash === stored;
}
