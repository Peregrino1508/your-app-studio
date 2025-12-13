import { useState, useEffect } from "react";
import { Video } from "@/types/video";
import { mockVideos } from "@/data/mockVideos";

const STORAGE_KEY = "meutube_videos";

export const useVideos = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load videos from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setVideos(parsed);
      } catch {
        setVideos(mockVideos);
      }
    } else {
      setVideos(mockVideos);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage whenever videos change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(videos));
    }
  }, [videos, isLoaded]);

  const addVideo = (video: Video) => {
    setVideos((prev) => [video, ...prev]);
  };

  const updateVideo = (updatedVideo: Video) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === updatedVideo.id ? updatedVideo : v))
    );
  };

  const deleteVideo = (id: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
  };

  return {
    videos,
    isLoaded,
    addVideo,
    updateVideo,
    deleteVideo,
  };
};
