export type VideoVisibility = 'channel' | 'public' | 'private' | 'both' | 'user_specific' | 'user_specific_public' | 'user_specific_private' | 'user_specific_both';

export interface Video {
  id: string;
  title: string;
  thumbnail: string;
  channelName: string;
  channelAvatar: string;
  views: string;
  uploadedAt: string;
  duration: string;
  videoUrl: string;
  channelId?: string;
  seriesId?: string;
  seasonId?: string;
  episodeNumber?: number;
  description?: string;
  seriesName?: string;
  seasonName?: string;
  category?: string;
  clientId?: string;
  visibility?: VideoVisibility;
  channelVisibility?: string;
  fileSize?: number;
}

export interface Category {
  id: string;
  name: string;
}
