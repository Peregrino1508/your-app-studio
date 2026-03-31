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

export const useWatchTimeTracker = ({ videoId, fileSize, videoDuration }: UseWatchTimeTrackerProps) => {
  const { user } = useAuth();
  const watchTimeRef = useRef(0); // segundos assistidos nesta sessão
  const lastSaveRef = useRef(0); // último tempo salvo
  const recordIdRef = useRef<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isTrackingRef = useRef(false);
  const hasStartedRef = useRef(false);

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
    if (watchTimeRef.current === 0) return;

    const sessionId = getSessionId();
    const durationSeconds = videoDuration || 0;
    const bytesTransferred = calculateBytesTransferred(watchTimeRef.current, durationSeconds, fileSize || 0);

    console.log("[WatchTimeTracker] Saving:", {
      videoId,
      watchSeconds: watchTimeRef.current,
      bytesTransferred,
      fileSize,
      videoDuration: durationSeconds,
      recordId: recordIdRef.current
    });

    try {
      if (recordIdRef.current) {
        // Atualiza registro existente
        const { error } = await supabase
          .from("video_watch_time")
          .update({
            watch_seconds: watchTimeRef.current,
            bytes_transferred: bytesTransferred,
            updated_at: new Date().toISOString(),
          })
          .eq("id", recordIdRef.current);
        
        if (error) {
          console.error("[WatchTimeTracker] Update error:", error);
        } else {
          console.log("[WatchTimeTracker] Updated successfully");
        }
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

        if (error) {
          console.error("[WatchTimeTracker] Insert error:", error);
        } else if (data) {
          recordIdRef.current = data.id;
          console.log("[WatchTimeTracker] Created new record:", data.id);
        }
      }

      lastSaveRef.current = watchTimeRef.current;
    } catch (error) {
      console.error("[WatchTimeTracker] Error saving watch time:", error);
    }
  }, [videoId, user?.id, fileSize, videoDuration, calculateBytesTransferred]);

  // Inicia o contador automaticamente quando o componente monta (para iframes)
  const startTracking = useCallback(() => {
    if (isTrackingRef.current) return;
    isTrackingRef.current = true;
    hasStartedRef.current = true;

    console.log("[WatchTimeTracker] Starting tracking for video:", videoId);

    intervalRef.current = setInterval(() => {
      watchTimeRef.current += 1;
      
      // Salva a cada 10 segundos
      if (watchTimeRef.current % 10 === 0) {
        console.log("[WatchTimeTracker] Auto-save at", watchTimeRef.current, "seconds");
        saveWatchTime();
      }
    }, 1000);
  }, [saveWatchTime, videoId]);

  // Para o contador
  const stopTracking = useCallback(() => {
    console.log("[WatchTimeTracker] Stopping tracking, total seconds:", watchTimeRef.current);
    isTrackingRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    // Salva imediatamente ao parar
    saveWatchTime();
  }, [saveWatchTime]);

  // Inicia o tracking automaticamente quando o VideoPlayer é montado
  // Isso é necessário porque iframes não permitem detectar eventos de play/pause
  useEffect(() => {
    // Pequeno delay para garantir que o componente está pronto
    const startDelay = setTimeout(() => {
      if (!hasStartedRef.current) {
        console.log("[WatchTimeTracker] Auto-starting tracking for iframe video");
        startTracking();
      }
    }, 1000);

    return () => {
      clearTimeout(startDelay);
    };
  }, [startTracking]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      console.log("[WatchTimeTracker] Component unmounting, final save");
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // Salva tempo final
      if (watchTimeRef.current > lastSaveRef.current) {
        saveWatchTime();
      }
    };
  }, [saveWatchTime]);

  // Reset quando muda de vídeo
  useEffect(() => {
    console.log("[WatchTimeTracker] Video changed to:", videoId);
    // Salva o tempo do vídeo anterior antes de resetar
    if (watchTimeRef.current > lastSaveRef.current && recordIdRef.current) {
      saveWatchTime();
    }
    
    watchTimeRef.current = 0;
    lastSaveRef.current = 0;
    recordIdRef.current = null;
    isTrackingRef.current = false;
    hasStartedRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    // Inicia novo tracking após reset
    const startDelay = setTimeout(() => {
      startTracking();
    }, 500);
    
    return () => clearTimeout(startDelay);
  }, [videoId, saveWatchTime, startTracking]);

  return {
    startTracking,
    stopTracking,
    getWatchedSeconds: () => watchTimeRef.current,
  };
};
