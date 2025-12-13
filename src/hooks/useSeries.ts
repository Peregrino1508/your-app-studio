import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Series {
  id: string;
  channel_id: string;
  name: string;
  description: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

export interface Season {
  id: string;
  series_id: string;
  season_number: number;
  name: string | null;
  created_at: string;
}

export const useSeries = (channelId?: string) => {
  const [series, setSeries] = useState<Series[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSeries = useCallback(async () => {
    try {
      let query = supabase
        .from("series")
        .select("*")
        .order("name", { ascending: true });

      if (channelId) {
        query = query.eq("channel_id", channelId);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSeries(data || []);
    } catch (error) {
      console.error("Error fetching series:", error);
    } finally {
      setIsLoading(false);
    }
  }, [channelId]);

  useEffect(() => {
    fetchSeries();
  }, [fetchSeries]);

  const addSeries = async (seriesData: { name: string; channel_id: string; description?: string; thumbnail_url?: string }) => {
    try {
      const { data, error } = await supabase
        .from("series")
        .insert({
          name: seriesData.name,
          channel_id: seriesData.channel_id,
          description: seriesData.description || null,
          thumbnail_url: seriesData.thumbnail_url || null,
        })
        .select()
        .single();

      if (error) throw error;

      setSeries((prev) => [...prev, data]);
      return { success: true, data };
    } catch (error: any) {
      console.error("Error adding series:", error);
      return { success: false, error: error.message };
    }
  };

  const deleteSeries = async (id: string) => {
    try {
      const { error } = await supabase
        .from("series")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setSeries((prev) => prev.filter((s) => s.id !== id));
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting series:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    series,
    isLoading,
    addSeries,
    deleteSeries,
    refetch: fetchSeries,
  };
};

export const useSeasons = (seriesId?: string) => {
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSeasons = useCallback(async () => {
    if (!seriesId) {
      setSeasons([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("seasons")
        .select("*")
        .eq("series_id", seriesId)
        .order("season_number", { ascending: true });

      if (error) throw error;
      setSeasons(data || []);
    } catch (error) {
      console.error("Error fetching seasons:", error);
    } finally {
      setIsLoading(false);
    }
  }, [seriesId]);

  useEffect(() => {
    fetchSeasons();
  }, [fetchSeasons]);

  const addSeason = async (seasonData: { series_id: string; season_number: number; name?: string }) => {
    try {
      const { data, error } = await supabase
        .from("seasons")
        .insert({
          series_id: seasonData.series_id,
          season_number: seasonData.season_number,
          name: seasonData.name || null,
        })
        .select()
        .single();

      if (error) throw error;

      setSeasons((prev) => [...prev, data].sort((a, b) => a.season_number - b.season_number));
      return { success: true, data };
    } catch (error: any) {
      console.error("Error adding season:", error);
      return { success: false, error: error.message };
    }
  };

  const deleteSeason = async (id: string) => {
    try {
      const { error } = await supabase
        .from("seasons")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setSeasons((prev) => prev.filter((s) => s.id !== id));
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting season:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    seasons,
    isLoading,
    addSeason,
    deleteSeason,
    refetch: fetchSeasons,
  };
};

export const useAllSeries = () => {
  const [allSeries, setAllSeries] = useState<Series[]>([]);
  const [allSeasons, setAllSeasons] = useState<Season[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [seriesRes, seasonsRes] = await Promise.all([
        supabase.from("series").select("*").order("name"),
        supabase.from("seasons").select("*").order("season_number"),
      ]);

      if (seriesRes.error) throw seriesRes.error;
      if (seasonsRes.error) throw seasonsRes.error;

      setAllSeries(seriesRes.data || []);
      setAllSeasons(seasonsRes.data || []);
    } catch (error) {
      console.error("Error fetching series data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    allSeries,
    allSeasons,
    isLoading,
    refetch: fetchAll,
  };
};
