import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { HardDrive, Database, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const DataTransferStats = () => {
  // Buscar total de transferências registradas
  const { data: totalTransferred, isLoading: loadingTransferred } = useQuery({
    queryKey: ["total-data-transferred"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_total_data_transferred");
      if (error) throw error;
      return data as number;
    },
  });

  // Buscar estimativa baseada em file_size * view_count
  const { data: estimatedTransfer, isLoading: loadingEstimated } = useQuery({
    queryKey: ["estimated-total-transfer"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_estimated_total_transfer");
      if (error) throw error;
      return data as number;
    },
  });

  // Buscar estatísticas detalhadas
  const { data: videoStats, isLoading: loadingStats } = useQuery({
    queryKey: ["video-stats-for-transfer"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("id, title, file_size, view_count");
      
      if (error) throw error;
      
      const totalVideos = data?.length || 0;
      const totalViews = data?.reduce((acc, v) => acc + (v.view_count || 0), 0) || 0;
      const totalFileSize = data?.reduce((acc, v) => acc + (v.file_size || 0), 0) || 0;
      const videosWithSize = data?.filter(v => v.file_size && v.file_size > 0).length || 0;
      
      return {
        totalVideos,
        totalViews,
        totalFileSize,
        videosWithSize,
      };
    },
  });

  const isLoading = loadingTransferred || loadingEstimated || loadingStats;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Database className="w-5 h-5 text-primary" />
          Estatísticas de Transferência de Dados
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-4">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Transferência Estimada Total */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
              <div className="p-2 rounded-full bg-primary/10">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Transferência Total Estimada</p>
                <p className="text-xl font-bold text-primary">
                  {formatBytes(estimatedTransfer || 0)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  (tamanho dos vídeos × visualizações)
                </p>
              </div>
            </div>

            <Separator />

            {/* Estatísticas Detalhadas */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-1">
                  <HardDrive className="w-4 h-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Armazenamento Total</p>
                </div>
                <p className="text-lg font-semibold">
                  {formatBytes(videoStats?.totalFileSize || 0)}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-xs text-muted-foreground mb-1">Total de Vídeos</p>
                <p className="text-lg font-semibold">{videoStats?.totalVideos || 0}</p>
              </div>

              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-xs text-muted-foreground mb-1">Visualizações Totais</p>
                <p className="text-lg font-semibold">
                  {(videoStats?.totalViews || 0).toLocaleString("pt-BR")}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-xs text-muted-foreground mb-1">Vídeos com Tamanho</p>
                <p className="text-lg font-semibold">
                  {videoStats?.videosWithSize || 0} / {videoStats?.totalVideos || 0}
                </p>
              </div>
            </div>

            {/* Transferências Registradas */}
            <div className="p-3 rounded-lg border border-border">
              <p className="text-xs text-muted-foreground mb-1">Transferências Registradas</p>
              <p className="text-lg font-semibold">{formatBytes(totalTransferred || 0)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Dados registrados manualmente
              </p>
            </div>

            {/* Nota informativa */}
            {videoStats?.videosWithSize === 0 && (
              <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                <p className="text-xs text-yellow-600 dark:text-yellow-400">
                  ⚠️ Nenhum vídeo possui tamanho de arquivo configurado. 
                  Adicione o tamanho em bytes no campo "Tamanho do Arquivo" ao cadastrar ou editar vídeos para calcular a transferência estimada.
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default DataTransferStats;
