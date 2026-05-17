import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Tv, ChevronRight } from "lucide-react";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import { useChannels } from "@/hooks/useChannels";
import { useUserSubscriptions } from "@/hooks/useUserSubscriptions";
import { useCurrentUserAccess } from "@/hooks/useCurrentUserAccess";
import { canAccessUserSpecificChannel } from "@/utils/visibility";
import { Button } from "@/components/ui/button";

const Subscriptions = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isLoading: isLoadingAuth } = useAuth();
  const { channels, isLoading: isLoadingChannels } = useChannels();
  const { subscribedChannelIds } = useUserSubscriptions(user?.id);
  const { accessMode, assignedChannelIds, isLoading: isLoadingUserAccess } = useCurrentUserAccess();

  const subscribedChannels = channels.filter((channel) => {
    if (!subscribedChannelIds.includes(channel.id)) return false;
    return canAccessUserSpecificChannel(channel.visibility, accessMode, assignedChannelIds.includes(channel.id), isAdmin);
  });

  const handleChannelClick = (channelId: string) => {
    navigate(`/channel/${channelId}`);
  };

  const isLoading = isLoadingAuth || isLoadingChannels || isLoadingUserAccess;

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Header with Sidebar */}
      <Header onGoHome={() => navigate("/")} />
      
      {/* Sub-header with back button */}
      <div className="sticky top-14 z-30 bg-secondary/50 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Inscrições</h1>
        </div>
      </div>

      <main className="px-4 py-4">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : !user ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Tv className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Faça login para ver suas inscrições
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Os canais que você se inscrever aparecerão aqui
            </p>
            <Button onClick={() => navigate("/auth")}>
              Fazer Login
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Subscribed Channels Section */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Tv className="w-5 h-5 text-muted-foreground" />
                <h2 className="font-semibold">Canais Inscritos</h2>
              </div>
              {subscribedChannels.length > 0 && (
                <span className="text-sm text-muted-foreground">
                  {subscribedChannels.length} canal(is)
                </span>
              )}
            </div>

            {subscribedChannels.length > 0 ? (
              <div className="space-y-2">
                {subscribedChannels.map((channel) => (
                  <div
                    key={channel.id}
                    onClick={() => handleChannelClick(channel.id)}
                    className="flex items-center gap-3 p-3 rounded-lg bg-secondary hover:bg-accent transition-colors cursor-pointer"
                  >
                    {channel.avatar_url ? (
                      <img
                        src={channel.avatar_url}
                        alt={channel.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Tv className="w-6 h-6 text-primary" />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{channel.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {channel.subscriber_count || 0} inscritos
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-secondary/50 rounded-lg">
                <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium mb-1">Nenhuma inscrição</p>
                <p className="text-sm text-muted-foreground">
                  Você ainda não está inscrito em nenhum canal
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Subscriptions;
