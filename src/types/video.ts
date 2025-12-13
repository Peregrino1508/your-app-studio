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
}

export interface Category {
  id: string;
  name: string;
}
