import { useState, useEffect } from "react";
import { Category } from "@/types/video";
import { Plus, X, Radio } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface CategoryChipsProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

interface LiveStream {
  id: string;
  title: string;
  youtube_video_id: string;
  visibility: string;
  is_live: boolean;
}

const CategoryChips = ({ categories, selectedCategory, onSelectCategory }: CategoryChipsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeLiveStreams, setActiveLiveStreams] = useState<LiveStream[]>([]);
  const [showLive, setShowLive] = useState(false);
  const visibleCount = 6;
  
  const visibleCategories = isExpanded ? categories : categories.slice(0, visibleCount);
  const hasMore = categories.length > visibleCount;

  // Fetch active live streams
  useEffect(() => {
    const fetchLiveStreams = async () => {
      const { data, error } = await supabase
        .from("live_streams" as any)
        .select("*")
        .eq("is_live", true);

      if (!error && data) {
        setActiveLiveStreams(data as unknown as LiveStream[]);
      }
    };

    fetchLiveStreams();

    // Subscribe to realtime changes
    const channel = supabase
      .channel('live-streams-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_streams'
        },
        () => {
          fetchLiveStreams();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const hasActiveLive = activeLiveStreams.length > 0;

  return (
    <div className="sticky top-14 z-40 bg-background py-3 border-b border-border">
      <div className="flex gap-3 px-4 overflow-x-auto hide-scrollbar flex-wrap items-center">
        {/* Live indicator button */}
        {hasActiveLive && (
          <button
            onClick={() => setShowLive(!showLive)}
            className={`chip flex items-center gap-2 ${
              showLive ? "chip-active" : "hover:bg-accent"
            } animate-pulse border border-red-500/50`}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <Radio className="w-4 h-4 text-red-500" />
            <span className="text-red-500 font-medium">Ao Vivo</span>
            <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
              {activeLiveStreams.length}
            </span>
          </button>
        )}

        {visibleCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => {
              onSelectCategory(category.id);
              setShowLive(false);
            }}
            className={`chip ${selectedCategory === category.id && !showLive ? "chip-active" : "hover:bg-accent"}`}
          >
            {category.name}
          </button>
        ))}
        {hasMore && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="chip hover:bg-accent flex items-center gap-1"
          >
            {isExpanded ? (
              <>
                <X size={14} />
                Menos
              </>
            ) : (
              <>
                <Plus size={14} />
                Mais
              </>
            )}
          </button>
        )}
      </div>

      {/* Live streams panel */}
      {showLive && hasActiveLive && (
        <div className="px-4 pt-3 border-t border-border mt-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeLiveStreams.map((stream) => (
              <a
                key={stream.id}
                href={`https://www.youtube.com/watch?v=${stream.youtube_video_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:border-red-500/50 transition-colors group"
              >
                <div className="relative">
                  <img
                    src={`https://img.youtube.com/vi/${stream.youtube_video_id}/mqdefault.jpg`}
                    alt={stream.title}
                    className="w-24 h-14 object-cover rounded"
                  />
                  <span className="absolute bottom-1 left-1 bg-red-600 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                    </span>
                    AO VIVO
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm truncate group-hover:text-red-500 transition-colors">
                    {stream.title}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {stream.visibility === 'public' ? 'Público' : 'Privado'}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryChips;
