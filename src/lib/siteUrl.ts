// Endereço público do site, usado nos links que o admin copia e envia para clientes
// (redefinição de senha, link de assinatura).
// Defina VITE_PUBLIC_SITE_URL no .env / na hospedagem quando o site tiver domínio próprio.
// Sem a variável, continua usando o site publicado no Lovable.
const LOVABLE_PUBLISHED_URL = "https://r6tubeplayer.lovable.app";

export const PUBLIC_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || LOVABLE_PUBLISHED_URL
).replace(/\/+$/, "");

/**
 * Origem para links enviados a clientes. Em ambientes de desenvolvimento
 * (localhost, preview do Lovable) usa PUBLIC_SITE_URL, porque esses endereços
 * não abrem para o cliente; no site publicado usa o próprio endereço.
 */
export function getPublicOrigin(): string {
  const host = window.location.hostname;
  const isDevOrPreview =
    host.includes("lovableproject.com") ||
    host.includes("id-preview--") ||
    host === "localhost" ||
    host === "127.0.0.1";
  return isDevOrPreview ? PUBLIC_SITE_URL : window.location.origin;
}
