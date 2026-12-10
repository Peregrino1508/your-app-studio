import type { Video } from "@/types/video";

const plural = (n: number, um: string, varios: string) => `há ${n} ${n === 1 ? um : varios}`;

/** Converte uma data em texto relativo ("hoje", "há 3 dias", "há 2 meses"). */
export const formatTimeAgo = (date: string | Date): string | null => {
  const time = new Date(date).getTime();
  if (Number.isNaN(time)) return null;
  const diffInDays = Math.floor((Date.now() - time) / (1000 * 60 * 60 * 24));

  if (diffInDays <= 0) return "hoje";
  if (diffInDays < 7) return plural(diffInDays, "dia", "dias");
  if (diffInDays < 30) return plural(Math.floor(diffInDays / 7), "semana", "semanas");
  if (diffInDays < 365) return plural(Math.floor(diffInDays / 30), "mês", "meses");
  return plural(Math.floor(diffInDays / 365), "ano", "anos");
};

/**
 * Texto de "quando foi publicado" de um vídeo.
 * O campo uploaded_at do banco guarda textos como "Agora" (não é data), então usamos a data real de
 * cadastro (created_at) e só caímos no texto antigo se ela não existir.
 */
export const videoTimeAgo = (video: Pick<Video, "uploadedAt" | "createdAt">): string =>
  (video.createdAt && formatTimeAgo(video.createdAt)) ||
  (video.uploadedAt && formatTimeAgo(video.uploadedAt)) ||
  video.uploadedAt ||
  "";
