import { useState, useEffect, useMemo } from "react";
import { Video } from "@/types/video";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Plus, Trash2, Edit2, Loader2, Tv, Film, Layers, Upload, ImageIcon, Tag, Globe, Lock, ArrowRightLeft, Search, ChevronsUpDown, Check, HardDrive, Users } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useChannels, Channel } from "@/hooks/useChannels";
import { useSeries, useSeasons, useAllSeries, Series, Season } from "@/hooks/useSeries";
import { useClients } from "@/hooks/useClients";
import { categories } from "@/data/mockVideos";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

interface VideoManagerProps {
  videos: Video[];
  onAddVideo: (video: Omit<Video, "id">) => Promise<{ success: boolean; error?: string }>;
  onUpdateVideo: (video: Video) => Promise<{ success: boolean; error?: string }>;
  onDeleteVideo: (id: string) => Promise<{ success: boolean; error?: string }>;
  selectedClientId?: string | null;
  viewMode?: 'public' | 'private' | 'both';
}

const extractGoogleDriveId = (url: string): string | null => {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /id=([a-zA-Z0-9_-]+)/,
    /^([a-zA-Z0-9_-]+)$/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const isGoogleDriveUrl = (url: string): boolean => {
  return url.includes("drive.google.com") || extractGoogleDriveId(url) !== null;
};

const isMegaUrl = (url: string): boolean => {
  return url.includes("mega.nz/file/");
};

const extractMegaFileInfo = (url: string): { fileId: string; key: string } | null => {
  // Format: https://mega.nz/file/FILE_ID#DECRYPTION_KEY
  const match = url.match(/mega\.nz\/file\/([a-zA-Z0-9_-]+)#(.+)/);
  if (match) {
    return { fileId: match[1], key: match[2] };
  }
  return null;
};

const isPlaybookUrl = (url: string): boolean => {
  return url.includes("playbook.com");
};

const extractPlaybookInfo = (url: string): { assetToken: string } | null => {
  // Format: playbook.com/s/PROJECT_ID/ASSET_ID?assetToken=TOKEN
  const assetTokenMatch = url.match(/assetToken=([a-zA-Z0-9_-]+)/);
  if (assetTokenMatch) {
    return { assetToken: assetTokenMatch[1] };
  }
  return null;
};

interface AssignableUser {
  id: string; // client_id if exists, otherwise user_id prefixed
  user_id: string;
  name: string;
  email: string;
  isClient: boolean;
  client_id?: string;
}

const VideoManagerAdmin = ({ videos, onAddVideo, onUpdateVideo, onDeleteVideo, selectedClientId, viewMode = 'public' }: VideoManagerProps) => {
  const { channels, addChannel, updateChannel, deleteChannel } = useChannels();
  const { clients } = useClients();
  const { allSeries, allSeasons, refetch: refetchAllSeries } = useAllSeries();
  const [allUsers, setAllUsers] = useState<AssignableUser[]>([]);

  // Fetch all users (profiles + clients) for channel assignment
  useEffect(() => {
    const fetchAllUsers = async () => {
      try {
        // Get all profiles
        const { data: profiles } = await (await import("@/integrations/supabase/client")).supabase
          .from("profiles")
          .select("user_id, first_name, last_name");

        if (!profiles) return;

        // Get emails for each user via admin function
        const usersWithEmails: AssignableUser[] = [];
        
        for (const profile of profiles) {
          const { data: email } = await (await import("@/integrations/supabase/client")).supabase
            .rpc("get_user_email_for_admin", { p_user_id: profile.user_id });
          
          const existingClient = clients.find(c => c.user_id === profile.user_id);
          
          usersWithEmails.push({
            id: existingClient?.id || `user_${profile.user_id}`,
            user_id: profile.user_id,
            name: `${profile.first_name} ${profile.last_name}`.trim(),
            email: email || "sem email",
            isClient: !!existingClient,
            client_id: existingClient?.id,
          });
        }

        // Also add clients that don't have profiles
        for (const client of clients) {
          if (!usersWithEmails.find(u => u.user_id === client.user_id)) {
            usersWithEmails.push({
              id: client.id,
              user_id: client.user_id,
              name: client.name,
              email: client.email,
              isClient: true,
              client_id: client.id,
            });
          }
        }

        setAllUsers(usersWithEmails);
      } catch (error) {
        console.error("Error fetching all users:", error);
      }
    };

    fetchAllUsers();
  }, [clients]);

  const [isOpen, setIsOpen] = useState(false);
  const [isChannelOpen, setIsChannelOpen] = useState(false);
  const [isSeriesOpen, setIsSeriesOpen] = useState(false);
  const [isSeasonOpen, setIsSeasonOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  
  // Edit states
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [editingSeries, setEditingSeries] = useState<Series | null>(null);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [isEditChannelOpen, setIsEditChannelOpen] = useState(false);
  const [isEditSeriesOpen, setIsEditSeriesOpen] = useState(false);
  const [isEditSeasonOpen, setIsEditSeasonOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    title: "",
    driveUrl: "",
    duration: "",
    channelId: "",
    seriesId: "",
    seasonId: "",
    episodeNumber: "",
    description: "",
    category: "all",
    fileSize: "",
    fileSizeUnit: "MB" as "MB" | "GB",
  });

  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelAvatar, setNewChannelAvatar] = useState("");
  const [newChannelVisibility, setNewChannelVisibility] = useState<string>("public");
  const [selectedVisibilities, setSelectedVisibilities] = useState<string[]>(["public"]);
  const [newChannelClientId, setNewChannelClientId] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedAssignedUserIds, setSelectedAssignedUserIds] = useState<string[]>([]);
  const [assignedUsersPopoverOpen, setAssignedUsersPopoverOpen] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [newSeriesName, setNewSeriesName] = useState("");
  const [newSeriesChannelId, setNewSeriesChannelId] = useState("");
  const [newSeriesThumbnail, setNewSeriesThumbnail] = useState("");
  const [newSeasonSeriesId, setNewSeasonSeriesId] = useState("");
  const [newSeasonNumber, setNewSeasonNumber] = useState("");
  const [newSeasonName, setNewSeasonName] = useState("");
  const [channelComboOpen, setChannelComboOpen] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string>("");
  const [recentChannelIds, setRecentChannelIds] = useState<string[]>([]);
  const [seriesComboOpen, setSeriesComboOpen] = useState(false);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>("");
  const [recentSeriesIds, setRecentSeriesIds] = useState<string[]>([]);
  const [seasonComboOpen, setSeasonComboOpen] = useState(false);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>("");
  const [recentSeasonIds, setRecentSeasonIds] = useState<string[]>([]);
  const [recentVideoIds, setRecentVideoIds] = useState<string[]>([]);

  // Mapping functions for multi-select visibility
  const mapVisibilitiesToDbValue = (visibilities: string[]) => {
    const hasUser = visibilities.includes("user_specific");
    const hasPublic = visibilities.includes("public");
    const hasPrivate = visibilities.includes("private");

    if (hasUser) {
      if (hasPublic && hasPrivate) return "user_specific_both";
      if (hasPublic) return "user_specific_public";
      if (hasPrivate) return "user_specific_private";
      return "user_specific";
    }
    
    if (hasPublic && hasPrivate) return "both";
    if (hasPublic) return "public";
    if (hasPrivate) return "private";
    return "public";
  };

  const mapDbValueToVisibilities = (value: string): string[] => {
    switch (value) {
      case 'both': return ['public', 'private'];
      case 'user_specific_both': return ['user_specific', 'public', 'private'];
      case 'user_specific_public': return ['user_specific', 'public'];
      case 'user_specific_private': return ['user_specific', 'private'];
      case 'user_specific': return ['user_specific', 'private'];
      default: return [value];
    }
  };

  // Helper function to add item to recent list (max 3, most recent first)
  const addToRecent = (id: string, recentList: string[], setRecent: React.Dispatch<React.SetStateAction<string[]>>) => {
    setRecent(prev => {
      const filtered = prev.filter(item => item !== id);
      return [id, ...filtered].slice(0, 3);
    });
  };

  // Get filtered series and seasons based on selection
  const filteredSeries = formData.channelId 
    ? allSeries.filter(s => s.channel_id === formData.channelId)
    : allSeries;
  
  const filteredSeasons = formData.seriesId
    ? allSeasons.filter(s => s.series_id === formData.seriesId)
    : [];

  const resetForm = () => {
    setFormData({
      title: "",
      driveUrl: "",
      duration: "",
      channelId: "",
      seriesId: "",
      seasonId: "",
      episodeNumber: "",
      description: "",
      category: "all",
      fileSize: "",
      fileSizeUnit: "MB",
    });
    setEditingVideo(null);
  };

  // Helper: converte o valor + unidade para bytes (arredonda para inteiro)
  const convertToBytes = (value: string, unit: "MB" | "GB"): number => {
    // Suporta vírgula como separador decimal (formato brasileiro)
    const normalizedValue = value.replace(',', '.');
    const num = parseFloat(normalizedValue);
    if (isNaN(num)) return 0;
    // Arredonda para inteiro pois o banco espera bigint
    return Math.round(unit === "GB" ? num * 1073741824 : num * 1048576);
  };

  // Helper: converte bytes para valor + unidade (para edição)
  const convertFromBytes = (bytes: number): { value: string; unit: "MB" | "GB" } => {
    if (bytes >= 1073741824) {
      return { value: (bytes / 1073741824).toFixed(2).replace(/\.?0+$/, ''), unit: "GB" };
    }
    return { value: (bytes / 1048576).toFixed(2).replace(/\.?0+$/, ''), unit: "MB" };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const url = formData.driveUrl.trim();
    const isMega = isMegaUrl(url);
    const megaInfo = extractMegaFileInfo(url);
    const driveId = extractGoogleDriveId(url);
    const isPlaybook = isPlaybookUrl(url);
    const playbookInfo = extractPlaybookInfo(url);
    
    // Validate URL - must be MEGA, Google Drive, or Playbook
    if (!isMega && !driveId && !isPlaybook) {
      toast({
        title: "URL inválida",
        description: "Por favor, insira um link válido do Google Drive, MEGA.nz ou Playbook.com",
        variant: "destructive",
      });
      return;
    }
    
    if (isMega && !megaInfo) {
      toast({
        title: "Link MEGA inválido",
        description: "O link do MEGA deve estar no formato: mega.nz/file/ID#CHAVE",
        variant: "destructive",
      });
      return;
    }

    if (isPlaybook && !playbookInfo) {
      toast({
        title: "Link Playbook inválido",
        description: "O link do Playbook deve conter o parâmetro assetToken",
        variant: "destructive",
      });
      return;
    }

    const selectedChannel = channels.find(c => c.id === formData.channelId);
    const selectedSeries = allSeries.find(s => s.id === formData.seriesId);

    setIsSubmitting(true);

    // Determine thumbnail and video URL based on source
    let thumbnail: string;
    let videoUrl: string;
    
    if (isMega && megaInfo) {
      // For MEGA, convert to embed URL
      videoUrl = `https://mega.nz/embed/${megaInfo.fileId}#${megaInfo.key}`;
      thumbnail = selectedSeries?.thumbnail_url || "https://images.unsplash.com/photo-1611162616475-46b635cb6868?w=640&h=360&fit=crop";
    } else if (isPlaybook) {
      // For Playbook, use the URL directly (will handle in VideoPlayer)
      videoUrl = url;
      thumbnail = selectedSeries?.thumbnail_url || "https://images.unsplash.com/photo-1611162616475-46b635cb6868?w=640&h=360&fit=crop";
    } else {
      // For Google Drive
      videoUrl = `https://drive.google.com/file/d/${driveId}/preview`;
      thumbnail = selectedSeries?.thumbnail_url || `https://drive.google.com/thumbnail?id=${driveId}&sz=w640`;
    }

    // When creating a new video, inherit visibility from the channel
    const channelVisibility = selectedChannel?.visibility as 'public' | 'private' | 'both' | undefined;
    const videoVisibility = editingVideo?.visibility || channelVisibility || 'public';

    const videoData = {
      title: formData.title,
      thumbnail,
      channelName: selectedChannel?.name || "Meu Canal",
      channelAvatar: selectedChannel?.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      views: editingVideo?.views || "0 visualizações",
      uploadedAt: editingVideo?.uploadedAt || "Agora",
      duration: formData.duration || "0:00",
      videoUrl,
      channelId: formData.channelId || undefined,
      seriesId: formData.seriesId || undefined,
      seasonId: formData.seasonId || undefined,
      episodeNumber: formData.episodeNumber ? parseInt(formData.episodeNumber) : undefined,
      description: formData.description || undefined,
      category: formData.category || "all",
      clientId: selectedClientId || undefined,
      visibility: videoVisibility,
      fileSize: formData.fileSize ? convertToBytes(formData.fileSize, formData.fileSizeUnit) : undefined,
    };

    try {
      if (editingVideo) {
        const result = await onUpdateVideo({ ...videoData, id: editingVideo.id });
        if (result.success) {
          toast({ title: "Vídeo atualizado!" });
          resetForm();
          setIsOpen(false);
        } else {
          throw new Error(result.error);
        }
      } else {
        const result = await onAddVideo(videoData);
        if (result.success) {
          toast({ title: "Vídeo adicionado!" });
          resetForm();
          setIsOpen(false);
        } else {
          throw new Error(result.error);
        }
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Ocorreu um erro. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (video: Video) => {
    // For MEGA URLs, convert back to share URL; for Google Drive, extract the ID; for Playbook, use as-is
    const isMega = video.videoUrl.includes("mega.nz");
    const isPlaybook = video.videoUrl.includes("playbook.com");
    let driveUrl: string;
    
    if (isMega) {
      // Convert embed URL back to share URL: mega.nz/embed/ID#KEY -> mega.nz/file/ID#KEY
      driveUrl = video.videoUrl.replace("mega.nz/embed/", "mega.nz/file/");
    } else if (isPlaybook) {
      // Playbook URLs are stored as-is
      driveUrl = video.videoUrl;
    } else {
      driveUrl = video.videoUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1] || video.videoUrl;
    }
    const fileSizeData = video.fileSize ? convertFromBytes(video.fileSize) : { value: "", unit: "MB" as const };
    setFormData({
      title: video.title,
      driveUrl,
      duration: video.duration,
      channelId: video.channelId || "",
      seriesId: video.seriesId || "",
      seasonId: video.seasonId || "",
      episodeNumber: video.episodeNumber?.toString() || "",
      description: video.description || "",
      category: video.category || "all",
      fileSize: fileSizeData.value,
      fileSizeUnit: fileSizeData.unit,
    });
    setEditingVideo(video);
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    const result = await onDeleteVideo(id);
    if (result.success) {
      toast({ title: "Vídeo removido!" });
    } else {
      toast({
        title: "Erro ao remover",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('channel-avatars')
        .upload(fileName, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('channel-avatars')
        .getPublicUrl(fileName);

      setNewChannelAvatar(publicUrl);
      toast({ title: "Imagem enviada!" });
    } catch (error: any) {
      toast({
        title: "Erro ao enviar imagem",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    setIsSubmitting(true);

    // Resolve client_id from selected user
    let resolvedClientId: string | null = null;
    if (selectedUserId) {
      const selectedUser = allUsers.find(u => u.user_id === selectedUserId);
      if (selectedUser?.client_id) {
        resolvedClientId = selectedUser.client_id;
      } else if (selectedUser) {
        // User is not a client yet - create client record
        try {
          const { data: newClient, error } = await (await import("@/integrations/supabase/client")).supabase
            .from("clients")
            .insert({
              user_id: selectedUser.user_id,
              name: selectedUser.name,
              email: selectedUser.email,
              access_mode: newChannelVisibility === 'public' ? 'public_only' : newChannelVisibility === 'private' ? 'private_only' : 'both',
            })
            .select()
            .single();

          if (error) throw error;
          resolvedClientId = newClient.id;
        } catch (err: any) {
          console.error("Error creating client for user:", err);
          toast({ title: "Erro ao vincular usuário", description: err.message, variant: "destructive" });
          setIsSubmitting(false);
          return;
        }
      }
    }

    const finalVisibility = mapVisibilitiesToDbValue(selectedVisibilities);
    
    const result = await addChannel({
      name: newChannelName.trim(),
      avatar_url: newChannelAvatar.trim() || undefined,
      visibility: finalVisibility as any,
      client_id: resolvedClientId,
    });

    if (result.success) {
      toast({ title: "Canal criado!" });
      setNewChannelName("");
      setNewChannelAvatar("");
      setNewChannelVisibility("public");
      setSelectedVisibilities(["public"]);
      setNewChannelClientId("");
      setSelectedUserId("");
      setIsChannelOpen(false);
    } else {
      toast({
        title: "Erro ao criar canal",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleAddSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSeriesName.trim() || !newSeriesChannelId) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await (await import("@/integrations/supabase/client")).supabase
        .from("series")
        .insert({
          name: newSeriesName.trim(),
          channel_id: newSeriesChannelId,
          thumbnail_url: newSeriesThumbnail.trim() || null,
        })
        .select()
        .single();

      if (error) throw error;

      toast({ title: "Novela/Série criada!" });
      setNewSeriesName("");
      setNewSeriesChannelId("");
      setNewSeriesThumbnail("");
      setIsSeriesOpen(false);
      refetchAllSeries();
    } catch (error: any) {
      toast({
        title: "Erro ao criar série",
        description: error.message,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleAddSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSeasonSeriesId || !newSeasonNumber) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await (await import("@/integrations/supabase/client")).supabase
        .from("seasons")
        .insert({
          series_id: newSeasonSeriesId,
          season_number: parseInt(newSeasonNumber),
          name: newSeasonName.trim() || null,
        })
        .select()
        .single();

      if (error) throw error;

      toast({ title: "Temporada criada!" });
      setNewSeasonSeriesId("");
      setNewSeasonNumber("");
      setNewSeasonName("");
      setIsSeasonOpen(false);
      refetchAllSeries();
    } catch (error: any) {
      toast({
        title: "Erro ao criar temporada",
        description: error.message,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleToggleChannelVisibility = async (channel: Channel) => {
    const nextVisibility = channel.visibility === 'public' ? 'private' : 
                           channel.visibility === 'private' ? 'both' : 'public';
    
    const result = await updateChannel(channel.id, { visibility: nextVisibility });
    if (result.success) {
      toast({ 
        title: "Visibilidade atualizada!", 
        description: `Canal agora está na área ${nextVisibility === 'public' ? 'pública' : nextVisibility === 'private' ? 'privada' : 'pública e privada'}.` 
      });
    } else {
      toast({
        title: "Erro ao atualizar canal",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleSetVideoVisibility = async (video: Video, newVisibility: 'public' | 'private' | 'both') => {
    const descriptions = {
      public: "Vídeo movido para a área pública.",
      private: "Vídeo movido para a área privada.",
      both: "Vídeo movido para ambas as áreas."
    };
    
    const result = await onUpdateVideo({ ...video, visibility: newVisibility });
    if (result.success) {
      toast({ 
        title: "Visibilidade do vídeo atualizada!", 
        description: descriptions[newVisibility]
      });
    } else {
      toast({
        title: "Erro ao atualizar visibilidade",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleDeleteChannel = async (channelId: string) => {
    const result = await deleteChannel(channelId);
    if (result.success) {
      toast({ title: "Canal removido!" });
    } else {
      toast({
        title: "Erro ao remover canal",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleDeleteSeries = async (seriesId: string) => {
    try {
      const { error } = await (await import("@/integrations/supabase/client")).supabase
        .from("series")
        .delete()
        .eq("id", seriesId);

      if (error) throw error;

      toast({ title: "Série removida!" });
      refetchAllSeries();
    } catch (error: any) {
      toast({
        title: "Erro ao remover série",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Edit handlers
  const handleEditChannel = async (channel: Channel) => {
    setEditingChannel(channel);
    setNewChannelName(channel.name);
    setNewChannelAvatar(channel.avatar_url || "");
    const visibilities = mapDbValueToVisibilities(channel.visibility);
    setNewChannelVisibility(channel.visibility);
    setSelectedVisibilities(visibilities);
    setNewChannelClientId(channel.client_id || "");

    // Load users currently assigned to this channel
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data } = await supabase
        .from("user_channels")
        .select("user_id")
        .eq("channel_id", channel.id);
      setSelectedAssignedUserIds(data?.map((row) => row.user_id) || []);
    } catch (err) {
      console.error("Error loading assigned users:", err);
      setSelectedAssignedUserIds([]);
    }

    setIsEditChannelOpen(true);
  };

  const handleUpdateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChannel || !newChannelName.trim()) return;

    setIsSubmitting(true);
    const finalVisibility = mapVisibilitiesToDbValue(selectedVisibilities);
    const result = await updateChannel(editingChannel.id, {
      name: newChannelName.trim(),
      avatar_url: newChannelAvatar.trim() || undefined,
      visibility: finalVisibility as any,
      client_id: finalVisibility.includes('user_specific') ? null : (newChannelClientId || null),
    });

    // Sync user_channels assignments when visibility is user-specific
    if (result.success && finalVisibility.startsWith('user_specific')) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        // Replace existing assignments
        await supabase.from("user_channels").delete().eq("channel_id", editingChannel.id);
        if (selectedAssignedUserIds.length > 0) {
          await supabase.from("user_channels").insert(
            selectedAssignedUserIds.map((uid) => ({
              channel_id: editingChannel.id,
              user_id: uid,
            }))
          );
        }
      } catch (err: any) {
        console.error("Error saving user assignments:", err);
        toast({ title: "Erro ao salvar usuários vinculados", description: err.message, variant: "destructive" });
      }
    } else if (result.success && newChannelVisibility !== 'user_specific') {
      // Clear any user-specific assignments if switching away
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        await supabase.from("user_channels").delete().eq("channel_id", editingChannel.id);
      } catch (err) {
        console.error("Error clearing user assignments:", err);
      }
    }

    if (result.success) {
      toast({ title: "Canal atualizado!" });
      setIsEditChannelOpen(false);
      setEditingChannel(null);
      setNewChannelName("");
      setNewChannelAvatar("");
      setNewChannelVisibility("public");
      setNewChannelClientId("");
      setSelectedAssignedUserIds([]);
    } else {
      toast({
        title: "Erro ao atualizar canal",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleEditSeries = (series: Series) => {
    setEditingSeries(series);
    setNewSeriesName(series.name);
    setNewSeriesChannelId(series.channel_id);
    setNewSeriesThumbnail(series.thumbnail_url || "");
    setIsEditSeriesOpen(true);
  };

  const handleUpdateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeries || !newSeriesName.trim() || !newSeriesChannelId) return;

    setIsSubmitting(true);
    try {
      const { error } = await (await import("@/integrations/supabase/client")).supabase
        .from("series")
        .update({
          name: newSeriesName.trim(),
          channel_id: newSeriesChannelId,
          thumbnail_url: newSeriesThumbnail.trim() || null,
        })
        .eq("id", editingSeries.id);

      if (error) throw error;

      toast({ title: "Série atualizada!" });
      setIsEditSeriesOpen(false);
      setEditingSeries(null);
      setNewSeriesName("");
      setNewSeriesChannelId("");
      setNewSeriesThumbnail("");
      refetchAllSeries();
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar série",
        description: error.message,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const handleEditSeason = (season: Season) => {
    setEditingSeason(season);
    setNewSeasonSeriesId(season.series_id);
    setNewSeasonNumber(season.season_number.toString());
    setNewSeasonName(season.name || "");
    setIsEditSeasonOpen(true);
  };

  const handleUpdateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeason || !newSeasonSeriesId || !newSeasonNumber) return;

    setIsSubmitting(true);
    try {
      const { error } = await (await import("@/integrations/supabase/client")).supabase
        .from("seasons")
        .update({
          series_id: newSeasonSeriesId,
          season_number: parseInt(newSeasonNumber),
          name: newSeasonName.trim() || null,
        })
        .eq("id", editingSeason.id);

      if (error) throw error;

      toast({ title: "Temporada atualizada!" });
      setIsEditSeasonOpen(false);
      setEditingSeason(null);
      setNewSeasonSeriesId("");
      setNewSeasonNumber("");
      setNewSeasonName("");
      refetchAllSeries();
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar temporada",
        description: error.message,
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const getSeriesName = (seriesId: string) => {
    return allSeries.find(s => s.id === seriesId)?.name || "Série";
  };

  const getSeasonDisplay = (seasonId: string) => {
    const season = allSeasons.find(s => s.id === seasonId);
    if (!season) return "";
    return season.name || `Temporada ${season.season_number}`;
  };

  return (
    <div className="p-4 bg-card rounded-lg border border-border mb-4 space-y-4">
      {/* Channel Management */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-md font-semibold text-foreground flex items-center gap-2">
            <Tv className="w-4 h-4" />
            Canais
          </h3>
          <Dialog open={isChannelOpen} onOpenChange={setIsChannelOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="gap-2">
                <Plus className="w-4 h-4" />
                Novo Canal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Criar Novo Canal</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddChannel} className="space-y-4">
                <div>
                  <Label htmlFor="channelName">Nome do Canal *</Label>
                  <Input
                    id="channelName"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="Ex: Novelas, Filmes, Séries..."
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <Label>Imagem do Canal</Label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        id="channelAvatar"
                        value={newChannelAvatar}
                        onChange={(e) => setNewChannelAvatar(e.target.value)}
                        placeholder="URL da imagem ou faça upload"
                        disabled={isSubmitting || isUploadingAvatar}
                        className="flex-1"
                      />
                      <label htmlFor="avatar-upload">
                        <input
                          id="avatar-upload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarUpload}
                          disabled={isSubmitting || isUploadingAvatar}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="cursor-pointer"
                          disabled={isSubmitting || isUploadingAvatar}
                          asChild
                        >
                          <span>
                            {isUploadingAvatar ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Upload className="w-4 h-4" />
                            )}
                          </span>
                        </Button>
                      </label>
                    </div>
                    {newChannelAvatar && (
                      <div className="flex items-center gap-2 p-2 bg-secondary/50 rounded-md">
                        <img 
                          src={newChannelAvatar} 
                          alt="Preview" 
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <span className="text-xs text-muted-foreground truncate flex-1">
                          Imagem selecionada
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => setNewChannelAvatar("")}
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Visibilidade do Canal (Selecione até 2)</Label>
                  <ToggleGroup 
                    type="multiple" 
                    value={selectedVisibilities} 
                    onValueChange={(vals) => {
                      if (vals.length <= 2) {
                        setSelectedVisibilities(vals);
                        setNewChannelVisibility(mapVisibilitiesToDbValue(vals));
                      }
                    }}
                    className="flex flex-wrap gap-2 justify-start"
                  >
                    <ToggleGroupItem value="public" aria-label="Área Pública" className="flex items-center gap-2 border border-border data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                      <Globe className="w-4 h-4" /> Pública
                    </ToggleGroupItem>
                    <ToggleGroupItem value="private" aria-label="Área Privada" className="flex items-center gap-2 border border-border data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                      <Lock className="w-4 h-4" /> Privada
                    </ToggleGroupItem>
                    <ToggleGroupItem value="user_specific" aria-label="Usuário Específico" className="flex items-center gap-2 border border-border data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                      <Users className="w-4 h-4" /> Específico
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <p className="text-[10px] text-muted-foreground italic">
                    {selectedVisibilities.includes('user_specific') 
                      ? "Restrito aos usuários selecionados." 
                      : "Disponível para todos os usuários nas áreas selecionadas."}
                  </p>
                </div>

                {/* Client/User Assignment (optional) */}
                <div className="space-y-2">
                  <Label>Atribuir a um Cliente/Usuário Específico (opcional)</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full justify-between font-normal"
                        type="button"
                        disabled={isSubmitting}
                      >
                        {selectedUserId
                          ? (() => {
                              const selected = allUsers.find(u => u.user_id === selectedUserId);
                              return selected ? `${selected.name} (${selected.email})` : "Selecione um usuário";
                            })()
                          : "Nenhum (disponível para todos)"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Buscar por nome ou email..." />
                        <CommandList>
                          <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="none"
                              onSelect={() => { setSelectedUserId(""); setNewChannelClientId(""); }}
                            >
                              <Check className={cn("mr-2 h-4 w-4", !selectedUserId ? "opacity-100" : "opacity-0")} />
                              Nenhum (disponível para todos)
                            </CommandItem>
                            {allUsers.map((user) => (
                              <CommandItem
                                key={user.user_id}
                                value={`${user.name} ${user.email}`}
                                onSelect={() => { setSelectedUserId(user.user_id); setNewChannelClientId(user.client_id || ""); }}
                              >
                                <Check className={cn("mr-2 h-4 w-4", selectedUserId === user.user_id ? "opacity-100" : "opacity-0")} />
                                {user.name} ({user.email})
                                {user.isClient && <span className="ml-2 text-xs text-muted-foreground">(cliente)</span>}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <p className="text-xs text-muted-foreground">
                    Se selecionado, o canal será exclusivo para este usuário e não aparecerá para outros.
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Criar Canal
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        {channels.length > 0 ? (
          <div className="space-y-3">
            {/* Combobox com busca para selecionar canal */}
            <Popover open={channelComboOpen} onOpenChange={setChannelComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={channelComboOpen}
                  className="w-full justify-between bg-background"
                >
                  {selectedChannelId ? (
                    <div className="flex items-center gap-2">
                      {(() => {
                        const channel = channels.find(c => c.id === selectedChannelId);
                        if (!channel) return "Selecione um canal...";
                        return (
                          <>
                            {channel.avatar_url ? (
                              <img src={channel.avatar_url} alt={channel.name} className="w-5 h-5 rounded-full object-cover" />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                                {channel.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span>{channel.name}</span>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Buscar canal... ({channels.length} disponíveis)</span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0 bg-background border border-border z-50" align="start">
                <Command>
                  <CommandInput placeholder="Digite para filtrar canais..." />
                  <CommandList>
                    <CommandEmpty>Nenhum canal encontrado.</CommandEmpty>
                    <CommandGroup>
                      {channels.map((channel) => (
                        <CommandItem
                          key={channel.id}
                          value={channel.name}
                          onSelect={() => {
                            setSelectedChannelId(channel.id);
                            addToRecent(channel.id, recentChannelIds, setRecentChannelIds);
                            setChannelComboOpen(false);
                          }}
                        >
                          <div className="flex items-center gap-2 flex-1">
                            {channel.avatar_url ? (
                              <img src={channel.avatar_url} alt={channel.name} className="w-5 h-5 rounded-full object-cover" />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                                {channel.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span>{channel.name}</span>
                            {(() => {
                              const vis = channel.visibility;
                              if (vis === 'public') return <Globe className="w-3 h-3 text-blue-500" />;
                              if (vis === 'private') return <Lock className="w-3 h-3 text-orange-500" />;
                              if (vis === 'both') return <><Globe className="w-3 h-3 text-blue-500" /><Lock className="w-3 h-3 text-orange-500" /></>;
                              if (vis?.startsWith('user_specific')) return <Users className="w-3 h-3 text-purple-500" />;
                              return null;
                            })()}
                          </div>
                          <Check
                            className={cn(
                              "ml-auto h-4 w-4",
                              selectedChannelId === channel.id ? "opacity-100" : "opacity-0"
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* Lista dos últimos 3 canais selecionados */}
            {recentChannelIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {recentChannelIds
                  .map(id => channels.find(c => c.id === id))
                  .filter(Boolean)
                  .map((channel) => (
                    <div 
                      id={`channel-${channel!.id}`}
                      key={channel!.id} 
                      className={cn(
                        "flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full transition-all cursor-pointer hover:bg-secondary",
                        selectedChannelId === channel!.id && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedChannelId(channel!.id)}
                    >
                      {channel!.avatar_url && (
                        <img src={channel!.avatar_url} alt={channel!.name} className="w-5 h-5 rounded-full object-cover" />
                      )}
                      <span className="text-sm text-foreground">{channel!.name}</span>
                      {(() => {
                        const vis = channel!.visibility;
                        if (vis === 'public') return <span title="Área Pública"><Globe className="w-3 h-3 text-blue-500" /></span>;
                        if (vis === 'private') return <span title="Área Privada"><Lock className="w-3 h-3 text-orange-500" /></span>;
                        if (vis === 'both') return <span className="flex items-center" title="Ambas as Áreas"><Globe className="w-3 h-3 text-blue-500" /><Lock className="w-3 h-3 text-orange-500 -ml-1" /></span>;
                        if (vis === 'user_specific') return <span title="Usuário Específico (Privada)"><Users className="w-3 h-3 text-purple-500" /><Lock className="w-3 h-3 text-orange-500 -ml-1" /></span>;
                        if (vis === 'user_specific_public') return <span title="Usuário Específico (Pública)"><Users className="w-3 h-3 text-purple-500" /><Globe className="w-3 h-3 text-blue-500 -ml-1" /></span>;
                        if (vis === 'user_specific_private') return <span title="Usuário Específico (Privada)"><Users className="w-3 h-3 text-purple-500" /><Lock className="w-3 h-3 text-orange-500 -ml-1" /></span>;
                        if (vis === 'user_specific_both') return <span title="Usuário Específico (Ambas)"><Users className="w-3 h-3 text-purple-500" /><Globe className="w-3 h-3 text-blue-500 -ml-1" /><Lock className="w-3 h-3 text-orange-500 -ml-1" /></span>;
                        return null;
                      })()}
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-5 w-5" 
                        onClick={(e) => { e.stopPropagation(); handleEditChannel(channel!); }}
                        title="Editar canal"
                      >
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-5 w-5" 
                            onClick={(e) => e.stopPropagation()}
                            title="Alterar visibilidade"
                          >
                            <ArrowRightLeft className="w-3 h-3 text-primary" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-background border border-border z-50">
                          {(() => {
                            const currentVisibilities = mapDbValueToVisibilities(channel!.visibility);
                            const toggleOption = async (option: string) => {
                              let next;
                              if (currentVisibilities.includes(option)) {
                                next = currentVisibilities.filter(v => v !== option);
                              } else {
                                if (currentVisibilities.length >= 2) {
                                  toast({ title: "Limite de 2 opções atingido", description: "Selecione no máximo 2 opções.", variant: "destructive" });
                                  return;
                                }
                                next = [...currentVisibilities, option];
                              }
                              const finalValue = mapVisibilitiesToDbValue(next);
                              await updateChannel(channel!.id, { visibility: finalValue });
                            };

                            return (
                              <>
                                <div 
                                  className="flex items-center gap-2 p-2 cursor-pointer hover:bg-accent rounded-sm"
                                  onClick={(e) => { e.stopPropagation(); toggleOption('public'); }}
                                >
                                  <div className={cn("w-4 h-4 border rounded flex items-center justify-center", currentVisibilities.includes('public') ? "bg-primary border-primary" : "border-muted-foreground")}>
                                    {currentVisibilities.includes('public') && <Check className="w-3 h-3 text-primary-foreground" />}
                                  </div>
                                  <Globe className="w-4 h-4 text-blue-500" />
                                  <span>Pública</span>
                                </div>
                                <div 
                                  className="flex items-center gap-2 p-2 cursor-pointer hover:bg-accent rounded-sm"
                                  onClick={(e) => { e.stopPropagation(); toggleOption('private'); }}
                                >
                                  <div className={cn("w-4 h-4 border rounded flex items-center justify-center", currentVisibilities.includes('private') ? "bg-primary border-primary" : "border-muted-foreground")}>
                                    {currentVisibilities.includes('private') && <Check className="w-3 h-3 text-primary-foreground" />}
                                  </div>
                                  <Lock className="w-4 h-4 text-orange-500" />
                                  <span>Privada</span>
                                </div>
                                <div 
                                  className="flex items-center gap-2 p-2 cursor-pointer hover:bg-accent rounded-sm"
                                  onClick={(e) => { e.stopPropagation(); toggleOption('user_specific'); }}
                                >
                                  <div className={cn("w-4 h-4 border rounded flex items-center justify-center", currentVisibilities.includes('user_specific') ? "bg-primary border-primary" : "border-muted-foreground")}>
                                    {currentVisibilities.includes('user_specific') && <Check className="w-3 h-3 text-primary-foreground" />}
                                  </div>
                                  <Users className="w-4 h-4 text-purple-500" />
                                  <span>Específico</span>
                                </div>
                              </>
                            );
                          })()}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleDeleteChannel(channel!.id); }}>
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum canal criado.</p>
        )}
      </div>

      {/* Series Management */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-md font-semibold text-foreground flex items-center gap-2">
            <Film className="w-4 h-4" />
            Novelas/Séries
          </h3>
          <Dialog open={isSeriesOpen} onOpenChange={setIsSeriesOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="gap-2" disabled={channels.length === 0}>
                <Plus className="w-4 h-4" />
                Nova Série
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Criar Nova Novela/Série</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddSeries} className="space-y-4">
                <div>
                  <Label>Canal *</Label>
                  <Select value={newSeriesChannelId} onValueChange={setNewSeriesChannelId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um canal" />
                    </SelectTrigger>
                    <SelectContent>
                      {channels.map((channel) => (
                        <SelectItem key={channel.id} value={channel.id}>
                          {channel.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="seriesName">Nome da Novela/Série *</Label>
                  <Input
                    id="seriesName"
                    value={newSeriesName}
                    onChange={(e) => setNewSeriesName(e.target.value)}
                    placeholder="Ex: Maria do Bairro, A Usurpadora..."
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <Label htmlFor="seriesThumbnail">URL da Capa</Label>
                  <Input
                    id="seriesThumbnail"
                    value={newSeriesThumbnail}
                    onChange={(e) => setNewSeriesThumbnail(e.target.value)}
                    placeholder="URL da imagem de capa"
                    disabled={isSubmitting}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting || !newSeriesChannelId}>
                  {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Criar Série
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        {allSeries.length > 0 ? (
          <div className="space-y-3">
            {/* Combobox com busca para selecionar série */}
            <Popover open={seriesComboOpen} onOpenChange={setSeriesComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={seriesComboOpen}
                  className="w-full justify-between bg-background"
                >
                  {selectedSeriesId ? (
                    <div className="flex items-center gap-2">
                      {(() => {
                        const series = allSeries.find(s => s.id === selectedSeriesId);
                        if (!series) return "Selecione uma série...";
                        const channelName = channels.find(c => c.id === series.channel_id)?.name;
                        return (
                          <>
                            <span>{series.name}</span>
                            <span className="text-xs text-muted-foreground">({channelName})</span>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Buscar série... ({allSeries.length} disponíveis)</span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0 bg-background border border-border z-50" align="start">
                <Command>
                  <CommandInput placeholder="Digite para filtrar séries..." />
                  <CommandList>
                    <CommandEmpty>Nenhuma série encontrada.</CommandEmpty>
                    <CommandGroup>
                      {allSeries.map((series) => {
                        const channelName = channels.find(c => c.id === series.channel_id)?.name;
                        return (
                          <CommandItem
                            key={series.id}
                            value={series.name}
                            onSelect={() => {
                              setSelectedSeriesId(series.id);
                              addToRecent(series.id, recentSeriesIds, setRecentSeriesIds);
                              setSeriesComboOpen(false);
                            }}
                          >
                            <div className="flex items-center gap-2 flex-1">
                              <span>{series.name}</span>
                              <span className="text-xs text-muted-foreground">({channelName})</span>
                            </div>
                            <Check
                              className={cn(
                                "ml-auto h-4 w-4",
                                selectedSeriesId === series.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* Lista das últimas 3 séries selecionadas */}
            {recentSeriesIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {recentSeriesIds
                  .map(id => allSeries.find(s => s.id === id))
                  .filter(Boolean)
                  .map((series) => (
                    <div 
                      id={`series-${series!.id}`}
                      key={series!.id} 
                      className={cn(
                        "flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full transition-all cursor-pointer hover:bg-secondary",
                        selectedSeriesId === series!.id && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedSeriesId(series!.id)}
                    >
                      <span className="text-sm text-foreground">{series!.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({channels.find(c => c.id === series!.channel_id)?.name})
                      </span>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleEditSeries(series!); }} title="Editar série">
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleDeleteSeries(series!.id); }} title="Remover série">
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhuma série criada. Crie um canal primeiro.</p>
        )}
      </div>

      {/* Season Management */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-md font-semibold text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Temporadas
          </h3>
          <Dialog open={isSeasonOpen} onOpenChange={setIsSeasonOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="gap-2" disabled={allSeries.length === 0}>
                <Plus className="w-4 h-4" />
                Nova Temporada
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Criar Nova Temporada</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddSeason} className="space-y-4">
                <div>
                  <Label>Série *</Label>
                  <Select value={newSeasonSeriesId} onValueChange={setNewSeasonSeriesId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma série" />
                    </SelectTrigger>
                    <SelectContent>
                      {allSeries.map((series) => (
                        <SelectItem key={series.id} value={series.id}>
                          {series.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="seasonNumber">Número da Temporada *</Label>
                  <Input
                    id="seasonNumber"
                    type="number"
                    min="1"
                    value={newSeasonNumber}
                    onChange={(e) => setNewSeasonNumber(e.target.value)}
                    placeholder="Ex: 1, 2, 3..."
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <Label htmlFor="seasonName">Nome da Temporada (opcional)</Label>
                  <Input
                    id="seasonName"
                    value={newSeasonName}
                    onChange={(e) => setNewSeasonName(e.target.value)}
                    placeholder="Ex: Primeira Fase, Início..."
                    disabled={isSubmitting}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting || !newSeasonSeriesId || !newSeasonNumber}>
                  {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Criar Temporada
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        {allSeasons.length > 0 ? (
          <div className="space-y-3">
            {/* Combobox com busca para selecionar temporada */}
            <Popover open={seasonComboOpen} onOpenChange={setSeasonComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={seasonComboOpen}
                  className="w-full justify-between bg-background"
                >
                  {selectedSeasonId ? (
                    <div className="flex items-center gap-2">
                      {(() => {
                        const season = allSeasons.find(s => s.id === selectedSeasonId);
                        if (!season) return "Selecione uma temporada...";
                        return (
                          <>
                            <span>{getSeriesName(season.series_id)} - T{season.season_number}</span>
                            {season.name && <span className="text-xs text-muted-foreground">({season.name})</span>}
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Buscar temporada... ({allSeasons.length} disponíveis)</span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0 bg-background border border-border z-50" align="start">
                <Command>
                  <CommandInput placeholder="Digite para filtrar temporadas..." />
                  <CommandList>
                    <CommandEmpty>Nenhuma temporada encontrada.</CommandEmpty>
                    <CommandGroup>
                      {allSeasons.map((season) => {
                        const seriesName = getSeriesName(season.series_id);
                        const displayName = `${seriesName} - T${season.season_number}${season.name ? ` (${season.name})` : ''}`;
                        return (
                          <CommandItem
                            key={season.id}
                            value={displayName}
                            onSelect={() => {
                              setSelectedSeasonId(season.id);
                              addToRecent(season.id, recentSeasonIds, setRecentSeasonIds);
                              setSeasonComboOpen(false);
                            }}
                          >
                            <div className="flex items-center gap-2 flex-1">
                              <span>{seriesName} - T{season.season_number}</span>
                              {season.name && <span className="text-xs text-muted-foreground">({season.name})</span>}
                            </div>
                            <Check
                              className={cn(
                                "ml-auto h-4 w-4",
                                selectedSeasonId === season.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* Lista das últimas 3 temporadas selecionadas */}
            {recentSeasonIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {recentSeasonIds
                  .map(id => allSeasons.find(s => s.id === id))
                  .filter(Boolean)
                  .map((season) => (
                    <div 
                      id={`season-${season!.id}`}
                      key={season!.id} 
                      className={cn(
                        "flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full transition-all cursor-pointer hover:bg-secondary",
                        selectedSeasonId === season!.id && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedSeasonId(season!.id)}
                    >
                      <span className="text-sm text-foreground">
                        {getSeriesName(season!.series_id)} - T{season!.season_number}
                        {season!.name && ` (${season!.name})`}
                      </span>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleEditSeason(season!); }} title="Editar temporada">
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhuma temporada criada. Crie uma série primeiro.</p>
        )}
      </div>

      {/* Video Management */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">
          {(() => {
            const areaLabels = {
              public: "Gerenciar Vídeos (Área Pública)",
              private: selectedClientId ? "Vídeos do Cliente (Área Privada)" : "Gerenciar Vídeos (Área Privada)",
              both: "Gerenciar Vídeos (Ambas as Áreas)"
            };
            return areaLabels[viewMode];
          })()}
        </h2>
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Capítulo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingVideo ? "Editar Capítulo" : "Adicionar Capítulo"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Título do Capítulo *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Capítulo 1 - O Início"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="driveUrl">Link do Vídeo *</Label>
                <Input
                  id="driveUrl"
                  value={formData.driveUrl}
                  onChange={(e) => setFormData({ ...formData, driveUrl: e.target.value })}
                  placeholder="Cole o link do Google Drive, MEGA.nz ou Playbook.com"
                  required
                  disabled={isSubmitting}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Suporta Google Drive, MEGA.nz e Playbook.com (compartilhamento público)
                </p>
              </div>
              <div>
                <Label>Canal *</Label>
                <Select
                  value={formData.channelId}
                  onValueChange={(value) => setFormData({ ...formData, channelId: value, seriesId: "", seasonId: "" })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um canal" />
                  </SelectTrigger>
                  <SelectContent>
                    {channels.map((channel) => (
                      <SelectItem key={channel.id} value={channel.id}>
                        {channel.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {formData.channelId && filteredSeries.length > 0 && (
                <div>
                  <Label>Novela/Série *</Label>
                  <Select
                    value={formData.seriesId}
                    onValueChange={(value) => setFormData({ ...formData, seriesId: value, seasonId: "" })}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma série" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredSeries.map((series) => (
                        <SelectItem key={series.id} value={series.id}>
                          {series.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {formData.seriesId && filteredSeasons.length > 0 && (
                <div>
                  <Label>Temporada</Label>
                  <Select
                    value={formData.seasonId}
                    onValueChange={(value) => setFormData({ ...formData, seasonId: value })}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma temporada" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredSeasons.map((season) => (
                        <SelectItem key={season.id} value={season.id}>
                          Temporada {season.season_number}{season.name && ` - ${season.name}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="episodeNumber">Número do Capítulo</Label>
                <Input
                  id="episodeNumber"
                  type="number"
                  min="1"
                  value={formData.episodeNumber}
                  onChange={(e) => setFormData({ ...formData, episodeNumber: e.target.value })}
                  placeholder="Ex: 1, 2, 3..."
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="duration">Duração</Label>
                <Input
                  id="duration"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="Ex: 45:30"
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="fileSize" className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4" />
                  Tamanho do Arquivo
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="fileSize"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.fileSize}
                    onChange={(e) => setFormData({ ...formData, fileSize: e.target.value })}
                    placeholder="Ex: 500"
                    disabled={isSubmitting}
                    className="flex-1"
                  />
                  <Select
                    value={formData.fileSizeUnit}
                    onValueChange={(value: "MB" | "GB") => setFormData({ ...formData, fileSizeUnit: value })}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MB">MB</SelectItem>
                      <SelectItem value="GB">GB</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Para calcular transferências de dados
                </p>
              </div>
              <div>
                <Label htmlFor="description">Descrição do Vídeo</Label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Escreva uma descrição personalizada para este capítulo..."
                  disabled={isSubmitting}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[80px] resize-y"
                />
              </div>
              <div>
                <Label className="flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Categoria/Gênero
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting || !formData.channelId}>
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingVideo ? "Salvar Alterações" : "Adicionar Capítulo"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Video Search Combobox */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            className="w-full justify-between bg-background mb-3"
          >
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">Buscar vídeo em todos os canais... ({videos.length} disponíveis)</span>
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0 bg-background border border-border z-50" align="start">
          <Command>
            <CommandInput placeholder="Digite para filtrar vídeos..." />
            <CommandList>
              <CommandEmpty>Nenhum vídeo encontrado.</CommandEmpty>
              <CommandGroup>
                {videos.map((video) => (
                  <CommandItem
                    key={video.id}
                    value={`${video.title} ${video.channelName}`}
                    onSelect={() => {
                      addToRecent(video.id, recentVideoIds, setRecentVideoIds);
                    }}
                  >
                    <div className="flex items-center gap-2 flex-1">
                      <span>{video.title}</span>
                      <span className="text-xs text-muted-foreground">({video.channelName})</span>
                    </div>
                    <Check
                      className={cn(
                        "ml-auto h-4 w-4",
                        recentVideoIds.includes(video.id) ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Lista dos últimos 3 vídeos selecionados */}
      {recentVideoIds.length > 0 ? (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {recentVideoIds
            .map(id => videos.find(v => v.id === id))
            .filter(Boolean)
            .map((video) => (
              <div key={video!.id} className="flex items-center justify-between p-2 bg-secondary/50 rounded-lg">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-foreground truncate">{video!.title}</span>
                    {(() => {
                      // Use the video's own visibility directly (not inheriting from channel for display)
                      const videoVisibility = video!.visibility || 'public';
                      
                      if (videoVisibility === 'private') {
                        return (
                          <span title="Área Privada" className="flex-shrink-0">
                            <Lock className="w-3 h-3 text-orange-500" />
                          </span>
                        );
                      } else if (videoVisibility === 'both') {
                        return (
                          <span title="Área Pública e Privada" className="flex-shrink-0 flex items-center gap-0.5">
                            <Globe className="w-3 h-3 text-blue-500" />
                            <Lock className="w-3 h-3 text-orange-500" />
                          </span>
                        );
                      } else if (videoVisibility === 'channel') {
                        // If still using channel visibility, show channel's visibility
                        const videoChannel = channels.find(c => c.id === video!.channelId);
                        const channelVis = videoChannel?.visibility || 'public';
                        if (channelVis === 'private') {
                          return (
                            <span title="Área Privada (do canal)" className="flex-shrink-0">
                              <Lock className="w-3 h-3 text-orange-500" />
                            </span>
                          );
                        } else if (channelVis === 'both') {
                          return (
                            <span title="Área Pública e Privada (do canal)" className="flex-shrink-0 flex items-center gap-0.5">
                              <Globe className="w-3 h-3 text-blue-500" />
                              <Lock className="w-3 h-3 text-orange-500" />
                            </span>
                          );
                        } else {
                          return (
                            <span title="Área Pública (do canal)" className="flex-shrink-0">
                              <Globe className="w-3 h-3 text-blue-500" />
                            </span>
                          );
                        }
                      } else {
                        return (
                          <span title="Área Pública" className="flex-shrink-0">
                            <Globe className="w-3 h-3 text-blue-500" />
                          </span>
                        );
                      }
                    })()}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {video!.channelName}
                    {video!.seriesId && ` • ${getSeriesName(video!.seriesId)}`}
                    {video!.episodeNumber && ` • Cap. ${video!.episodeNumber}`}
                  </span>
                </div>
                <div className="flex gap-1">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        title="Alterar visibilidade do vídeo"
                      >
                        <ArrowRightLeft className="w-4 h-4 text-primary" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-background border border-border z-50">
                      <DropdownMenuItem 
                        onClick={() => handleSetVideoVisibility(video!, 'public')}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Globe className="w-4 h-4 text-blue-500" />
                        <span>Área Pública</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleSetVideoVisibility(video!, 'private')}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Lock className="w-4 h-4 text-orange-500" />
                        <span>Área Privada</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleSetVideoVisibility(video!, 'both')}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Globe className="w-4 h-4 text-blue-500" />
                        <Lock className="w-4 h-4 text-orange-500" />
                        <span>Ambas as Áreas</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button variant="ghost" size="icon" onClick={() => handleEdit(video!)}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(video!.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">
          Nenhum capítulo selecionado. Use a busca acima para selecionar vídeos.
        </p>
      )}

      {/* Edit Channel Dialog */}
      <Dialog open={isEditChannelOpen} onOpenChange={(open) => { setIsEditChannelOpen(open); if (!open) { setEditingChannel(null); setNewChannelName(""); setNewChannelAvatar(""); setNewChannelVisibility("public"); setNewChannelClientId(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Canal</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateChannel} className="space-y-4">
            <div>
              <Label htmlFor="editChannelName">Nome do Canal *</Label>
              <Input
                id="editChannelName"
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="Ex: Novelas, Filmes, Séries..."
                required
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label>Imagem do Canal</Label>
              <Input
                value={newChannelAvatar}
                onChange={(e) => setNewChannelAvatar(e.target.value)}
                placeholder="URL da imagem"
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label>Visibilidade (Selecione até 2)</Label>
              <ToggleGroup 
                type="multiple" 
                value={selectedVisibilities} 
                onValueChange={(vals) => {
                  if (vals.length <= 2) {
                    setSelectedVisibilities(vals);
                    setNewChannelVisibility(mapVisibilitiesToDbValue(vals));
                  }
                }}
                className="flex flex-wrap gap-2 justify-start mt-2"
              >
                <ToggleGroupItem value="public" aria-label="Área Pública" className="flex items-center gap-2 border border-border data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                  <Globe className="w-3 h-3" /> Pública
                </ToggleGroupItem>
                <ToggleGroupItem value="private" aria-label="Área Privada" className="flex items-center gap-2 border border-border data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                  <Lock className="w-3 h-3" /> Privada
                </ToggleGroupItem>
                <ToggleGroupItem value="user_specific" aria-label="Usuário Específico" className="flex items-center gap-2 border border-border data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                  <Users className="w-3 h-3" /> Específico
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            {selectedVisibilities.includes('user_specific') ? (
              <div>
                <Label>Adicionar a usuários específicos</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  O canal e seus vídeos aparecerão apenas para os usuários selecionados (e administradores).
                </p>
                <Popover open={assignedUsersPopoverOpen} onOpenChange={setAssignedUsersPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between"
                    >
                      {selectedAssignedUserIds.length > 0
                        ? `${selectedAssignedUserIds.length} usuário(s) selecionado(s)`
                        : "Selecionar usuários..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-popover" align="start">
                    <Command>
                      <CommandInput placeholder="Buscar usuário por nome ou e-mail..." />
                      <CommandList>
                        <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                        <CommandGroup>
                          {allUsers.map((u) => {
                            const isSelected = selectedAssignedUserIds.includes(u.user_id);
                            return (
                              <CommandItem
                                key={u.user_id}
                                value={`${u.name} ${u.email}`}
                                onSelect={() => {
                                  setSelectedAssignedUserIds((prev) =>
                                    isSelected
                                      ? prev.filter((id) => id !== u.user_id)
                                      : [...prev, u.user_id]
                                  );
                                }}
                              >
                                <Check className={cn("mr-2 h-4 w-4", isSelected ? "opacity-100" : "opacity-0")} />
                                <div className="flex flex-col">
                                  <span className="text-sm">{u.name || "(sem nome)"}</span>
                                  <span className="text-xs text-muted-foreground">{u.email}</span>
                                </div>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {selectedAssignedUserIds.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selectedAssignedUserIds.map((uid) => {
                      const u = allUsers.find((x) => x.user_id === uid);
                      return (
                        <span key={uid} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-secondary text-foreground border border-border">
                          {u?.name || u?.email || uid.slice(0, 6)}
                          <button
                            type="button"
                            onClick={() => setSelectedAssignedUserIds((prev) => prev.filter((id) => id !== uid))}
                            className="ml-1 hover:text-destructive"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              clients.length > 0 && (
                <div>
                  <Label>Vincular a Cliente</Label>
                  <Select value={newChannelClientId || "none"} onValueChange={(v) => setNewChannelClientId(v === "none" ? "" : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Nenhum cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )
            )}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Salvar Alterações
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Series Dialog */}
      <Dialog open={isEditSeriesOpen} onOpenChange={(open) => { setIsEditSeriesOpen(open); if (!open) { setEditingSeries(null); setNewSeriesName(""); setNewSeriesChannelId(""); setNewSeriesThumbnail(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Novela/Série</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateSeries} className="space-y-4">
            <div>
              <Label>Canal *</Label>
              <Select value={newSeriesChannelId} onValueChange={setNewSeriesChannelId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um canal" />
                </SelectTrigger>
                <SelectContent>
                  {channels.map((channel) => (
                    <SelectItem key={channel.id} value={channel.id}>
                      {channel.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="editSeriesName">Nome da Novela/Série *</Label>
              <Input
                id="editSeriesName"
                value={newSeriesName}
                onChange={(e) => setNewSeriesName(e.target.value)}
                placeholder="Ex: Maria do Bairro, A Usurpadora..."
                required
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label htmlFor="editSeriesThumbnail">URL da Capa</Label>
              <Input
                id="editSeriesThumbnail"
                value={newSeriesThumbnail}
                onChange={(e) => setNewSeriesThumbnail(e.target.value)}
                placeholder="URL da imagem de capa"
                disabled={isSubmitting}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting || !newSeriesChannelId}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Salvar Alterações
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Season Dialog */}
      <Dialog open={isEditSeasonOpen} onOpenChange={(open) => { setIsEditSeasonOpen(open); if (!open) { setEditingSeason(null); setNewSeasonSeriesId(""); setNewSeasonNumber(""); setNewSeasonName(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Temporada</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateSeason} className="space-y-4">
            <div>
              <Label>Série *</Label>
              <Select value={newSeasonSeriesId} onValueChange={setNewSeasonSeriesId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma série" />
                </SelectTrigger>
                <SelectContent>
                  {allSeries.map((series) => (
                    <SelectItem key={series.id} value={series.id}>
                      {series.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="editSeasonNumber">Número da Temporada *</Label>
              <Input
                id="editSeasonNumber"
                type="number"
                min="1"
                value={newSeasonNumber}
                onChange={(e) => setNewSeasonNumber(e.target.value)}
                placeholder="Ex: 1, 2, 3..."
                required
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label htmlFor="editSeasonName">Nome da Temporada (opcional)</Label>
              <Input
                id="editSeasonName"
                value={newSeasonName}
                onChange={(e) => setNewSeasonName(e.target.value)}
                placeholder="Ex: Primeira Fase, Início..."
                disabled={isSubmitting}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting || !newSeasonSeriesId || !newSeasonNumber}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Salvar Alterações
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VideoManagerAdmin;