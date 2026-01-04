import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Category } from "@/types/video";
import { Plus, X, Radio, ArrowLeft, Lock, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useCurrentUserAccess } from "@/hooks/useCurrentUserAccess";

interface CategoryChipsProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  currentViewMode?: 'public' | 'private' | 'both';
  isAdmin?: boolean;
}

interface LiveStream {
  id: string;
  title: string;
  youtube_video_id: string;
  visibility: string;
  is_live: boolean;
}

const CategoryChips = ({ 
  categories, 
  selectedCategory, 
  onSelectCategory,
  currentViewMode = 'public',
  isAdmin = false
}: CategoryChipsProps) => {
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeLiveStreams, setActiveLiveStreams] = useState<LiveStream[]>([]);
  const [showLive, setShowLive] = useState(false);
  const [selectedStream, setSelectedStream] = useState<LiveStream | null>(null);
  const [user, setUser] = useState<any>(null);
  const { accessMode, isLoading: isAccessLoading } = useCurrentUserAccess();
  const visibleCount = 6;
  
  const visibleCategories = isExpanded ? categories : categories.slice(0, visibleCount);
  const hasMore = categories.length > visibleCount;

  // Check auth status
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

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

  // Filter live streams based on user's actual access permissions
  const filteredLiveStreams = activeLiveStreams.filter((stream) => {
    // Admins can see all lives
    if (isAdmin) return true;
    
    // While loading access mode, don't show any lives to non-admins
    // This prevents showing lives before we know the user's real permissions
    if (isAccessLoading) return false;
    
    // If user is not logged in, don't show any lives
    if (!user) return false;
    
    // Determine user's actual access areas based on their access_mode setting
    const userCanAccessPublic = accessMode === 'public_only' || accessMode === 'both';
    const userCanAccessPrivate = accessMode === 'private_only' || accessMode === 'both';
    
    // 'both' visibility - user can see if they have access to at least one area
    if (stream.visibility === 'both') {
      return userCanAccessPublic || userCanAccessPrivate;
    }
    
    // 'public' visibility - ONLY users with public access can see
    if (stream.visibility === 'public') {
      return userCanAccessPublic;
    }
    
    // 'private' visibility - ONLY users with private access can see
    if (stream.visibility === 'private') {
      return userCanAccessPrivate;
    }
    
    return false;
  });

  const hasActiveLive = filteredLiveStreams.length > 0;

  const handleStreamClick = (stream: LiveStream) => {
    if (!user) {
      toast({
        title: "Login necessário",
        description: "Você precisa fazer login para assistir às lives.",
      });
      navigate("/auth");
      return;
    }
    setSelectedStream(stream);
  };

  const handleBackFromStream = () => {
    setSelectedStream(null);
  };

  const getVisibilityLabel = (visibility: string) => {
    switch (visibility) {
      case 'public':
        return 'Área Pública';
      case 'private':
        return 'Área Privada';
      case 'both':
        return 'Todas as Áreas';
      default:
        return visibility;
    }
  };

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'public':
        return <Globe className="w-3 h-3" />;
      case 'private':
        return <Lock className="w-3 h-3" />;
      case 'both':
        return (
          <span className="flex gap-0.5">
            <Globe className="w-3 h-3" />
            <Lock className="w-3 h-3" />
          </span>
        );
      default:
        return null;
    }
  };

  // If a stream is selected, show the embedded player
  if (selectedStream) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-4 p-4 border-b border-border bg-card">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBackFromStream}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              <span className="text-xs font-medium text-red-500 uppercase">Ao Vivo</span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                {getVisibilityIcon(selectedStream.visibility)}
                {getVisibilityLabel(selectedStream.visibility)}
              </span>
            </div>
            <h1 className="font-semibold text-lg truncate">{selectedStream.title}</h1>
          </div>
        </div>

        {/* Video Player */}
        <div className="flex-1 bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${selectedStream.youtube_video_id}?autoplay=1&rel=0`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            title={selectedStream.title}
          />
        </div>
      </div>
    );
  }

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
              {filteredLiveStreams.length}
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
            {filteredLiveStreams.map((stream) => (
              <button
                key={stream.id}
                onClick={() => handleStreamClick(stream)}
                className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:border-red-500/50 transition-colors group text-left"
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
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    {getVisibilityIcon(stream.visibility)}
                    {getVisibilityLabel(stream.visibility)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryChips;
