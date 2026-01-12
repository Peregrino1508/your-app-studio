import { useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

interface UseWatchTimeTrackerProps {
  videoId: string;
  fileSize?: number;
  videoDuration?: number; // duração em segundos
}

// Gera ou recupera session_id do localStorage
const getSessionId = (): string => {
  let sessionId = localStorage.getItem("watch_session_id");
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    localStorage.setItem("watch_session_id", sessionId);
  }
  return sessionId;
};

// Converte duração "MM:SS" ou "HH:MM:SS" para segundos
const parseDurationToSeconds = (duration: string): number => {
  if (!duration) return 0;
  const parts = duration.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
};

export const useWatchTimeTracker = ({ videoId, fileSize, videoDuration }: UseWatchTimeTrackerProps) => {
  const { user } = useAuth();
  const watchTimeRef = useRef(0); // segundos assistidos nesta sessão
  const lastSaveRef = useRef(0); // último tempo salvo
  const recordIdRef = useRef<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPlayingRef = useRef(false);

  // Calcula bytes transferidos baseado no tempo assistido
  const calculateBytesTransferred = useCallback((watchSeconds: number, totalDurationSeconds: number, totalFileSize: number): number => {
    if (!totalDurationSeconds || !totalFileSize) return 0;
    // Bytes = (tempo assistido / duração total) * tamanho do arquivo
    const ratio = Math.min(watchSeconds / totalDurationSeconds, 1); // máximo 100%
    return Math.floor(ratio * totalFileSize);
  }, []);

  // Salva o tempo de visualização no banco
  const saveWatchTime = useCallback(async () => {
    if (watchTimeRef.current <= lastSaveRef.current) return;

    const sessionId = getSessionId();
    const durationSeconds = videoDuration || 0;
    const bytesTransferred = calculateBytesTransferred(watchTimeRef.current, durationSeconds, fileSize || 0);

    try {
      if (recordIdRef.current) {
        // Atualiza registro existente
        await supabase
          .from("video_watch_time")
          .update({
            watch_seconds: watchTimeRef.current,
            bytes_transferred: bytesTransferred,
            updated_at: new Date().toISOString(),
          })
          .eq("id", recordIdRef.current);
      } else {
        // Cria novo registro
        const { data, error } = await supabase
          .from("video_watch_time")
          .insert({
            video_id: videoId,
            user_id: user?.id || null,
            session_id: sessionId,
            watch_seconds: watchTimeRef.current,
            bytes_transferred: bytesTransferred,
          })
          .select("id")
          .single();

        if (!error && data) {
          recordIdRef.current = data.id;
        }
      }

      lastSaveRef.current = watchTimeRef.current;
    } catch (error) {
      console.error("Error saving watch time:", error);
    }
  }, [videoId, user?.id, fileSize, videoDuration, calculateBytesTransferred]);

  // Inicia o contador quando o vídeo está tocando
  const startTracking = useCallback(() => {
    if (isPlayingRef.current) return;
    isPlayingRef.current = true;

    intervalRef.current = setInterval(() => {
      watchTimeRef.current += 1;
      
      // Salva a cada 10 segundos
      if (watchTimeRef.current % 10 === 0) {
        saveWatchTime();
      }
    }, 1000);
  }, [saveWatchTime]);

  // Para o contador quando o vídeo pausa
  const stopTracking = useCallback(() => {
    isPlayingRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    // Salva imediatamente ao pausar
    saveWatchTime();
  }, [saveWatchTime]);

  // Registra handlers para o elemento de vídeo
  const registerVideoElement = useCallback((videoElement: HTMLVideoElement | null) => {
    if (!videoElement) return;

    const handlePlay = () => startTracking();
    const handlePause = () => stopTracking();
    const handleEnded = () => stopTracking();

    videoElement.addEventListener("play", handlePlay);
    videoElement.addEventListener("pause", handlePause);
    videoElement.addEventListener("ended", handleEnded);

    return () => {
      videoElement.removeEventListener("play", handlePlay);
      videoElement.removeEventListener("pause", handlePause);
      videoElement.removeEventListener("ended", handleEnded);
    };
  }, [startTracking, stopTracking]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      // Salva tempo final
      if (watchTimeRef.current > lastSaveRef.current) {
        saveWatchTime();
      }
    };
  }, [saveWatchTime]);

  // Reset quando muda de vídeo
  useEffect(() => {
    watchTimeRef.current = 0;
    lastSaveRef.current = 0;
    recordIdRef.current = null;
    isPlayingRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [videoId]);

  return {
    registerVideoElement,
    startTracking,
    stopTracking,
    getWatchedSeconds: () => watchTimeRef.current,
  };
};
