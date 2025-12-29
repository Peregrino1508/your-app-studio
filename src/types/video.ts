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
}

export interface Category {
  id: string;
  name: string;
}
