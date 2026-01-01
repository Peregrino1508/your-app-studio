import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Mail, Eye, EyeOff, Loader2, Send, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SmtpConfig {
  id?: string;
  host: string;
  port: number;
  username: string;
  password: string;
  from_email: string;
  from_name: string;
  encryption: string;
  is_active: boolean;
}

const SmtpSettings = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [config, setConfig] = useState<SmtpConfig>({
    host: "",
    port: 587,
    username: "",
    password: "",
    from_email: "",
    from_name: "R6Tube",
    encryption: "tls",
    is_active: true,
  });
  const [testEmail, setTestEmail] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchSmtpSettings();
    }
  }, [isOpen]);

  const fetchSmtpSettings = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("smtp_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setConfig({
          id: data.id,
          host: data.host,
          port: data.port,
          username: data.username,
          password: data.password,
          from_email: data.from_email,
          from_name: data.from_name,
          encryption: data.encryption,
          is_active: data.is_active,
        });
      }
    } catch (error) {
      console.error("Error fetching SMTP settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config.host || !config.username || !config.password || !config.from_email) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      if (config.id) {
        const { error } = await supabase
          .from("smtp_settings")
          .update({
            host: config.host,
            port: config.port,
            username: config.username,
            password: config.password,
            from_email: config.from_email,
            from_name: config.from_name,
            encryption: config.encryption,
            is_active: config.is_active,
          })
          .eq("id", config.id);

        if (error) throw error;
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from("smtp_settings")
          .insert({
            host: config.host,
            port: config.port,
            username: config.username,
            password: config.password,
            from_email: config.from_email,
            from_name: config.from_name,
            encryption: config.encryption,
            is_active: config.is_active,
            created_by: user?.id,
          })
          .select()
          .single();

        if (error) throw error;
        setConfig(prev => ({ ...prev, id: data.id }));
      }

      toast({
        title: "Sucesso",
        description: "Configurações SMTP salvas com sucesso",
      });
    } catch (error: any) {
      console.error("Error saving SMTP settings:", error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar configurações",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      toast({
        title: "Erro",
        description: "Digite um email para teste",
        variant: "destructive",
      });
      return;
    }

    if (!config.id) {
      toast({
        title: "Erro",
        description: "Salve as configurações primeiro",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-credentials-email", {
        body: {
          to: testEmail,
          email: testEmail,
          password: "teste123",
          isTest: true,
        },
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: "Sucesso",
          description: "Email de teste enviado com sucesso!",
        });
      } else {
        throw new Error(data.error || "Erro ao enviar email");
      }
    } catch (error: any) {
      console.error("Error sending test email:", error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao enviar email de teste",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start gap-2">
          <Mail className="w-4 h-4" />
          Configurações SMTP
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Configurações SMTP
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
              <div className="flex items-center gap-2">
                {config.id ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <Mail className="w-4 h-4 text-muted-foreground" />
                )}
                <span className="text-sm">
                  {config.id ? "SMTP Configurado" : "SMTP não configurado"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="smtp-active" className="text-sm">Ativo</Label>
                <Switch
                  id="smtp-active"
                  checked={config.is_active}
                  onCheckedChange={(checked) => setConfig(prev => ({ ...prev, is_active: checked }))}
                />
              </div>
            </div>

            {/* Server Settings */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Servidor</h4>
              
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <Label htmlFor="smtp-host">Host *</Label>
                  <Input
                    id="smtp-host"
                    placeholder="smtp.gmail.com"
                    value={config.host}
                    onChange={(e) => setConfig(prev => ({ ...prev, host: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="smtp-port">Porta *</Label>
                  <Input
                    id="smtp-port"
                    type="number"
                    placeholder="587"
                    value={config.port}
                    onChange={(e) => setConfig(prev => ({ ...prev, port: parseInt(e.target.value) || 587 }))}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="smtp-encryption">Criptografia</Label>
                <Select
                  value={config.encryption}
                  onValueChange={(value) => setConfig(prev => ({ ...prev, encryption: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tls">TLS</SelectItem>
                    <SelectItem value="ssl">SSL</SelectItem>
                    <SelectItem value="none">Nenhuma</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Authentication */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Autenticação</h4>
              
              <div className="space-y-1">
                <Label htmlFor="smtp-username">Usuário *</Label>
                <Input
                  id="smtp-username"
                  placeholder="seu@email.com"
                  value={config.username}
                  onChange={(e) => setConfig(prev => ({ ...prev, username: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="smtp-password">Senha *</Label>
                <div className="relative">
                  <Input
                    id="smtp-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Senha do SMTP"
                    value={config.password}
                    onChange={(e) => setConfig(prev => ({ ...prev, password: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* From Settings */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Remetente</h4>
              
              <div className="space-y-1">
                <Label htmlFor="smtp-from-email">Email do Remetente *</Label>
                <Input
                  id="smtp-from-email"
                  placeholder="noreply@seudominio.com"
                  value={config.from_email}
                  onChange={(e) => setConfig(prev => ({ ...prev, from_email: e.target.value }))}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="smtp-from-name">Nome do Remetente</Label>
                <Input
                  id="smtp-from-name"
                  placeholder="R6Tube"
                  value={config.from_name}
                  onChange={(e) => setConfig(prev => ({ ...prev, from_name: e.target.value }))}
                />
              </div>
            </div>

            {/* Save Button */}
            <Button onClick={handleSave} disabled={isSaving} className="w-full">
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar Configurações"
              )}
            </Button>

            {/* Test Email Section */}
            {config.id && (
              <div className="space-y-3 pt-4 border-t">
                <h4 className="text-sm font-medium text-muted-foreground">Testar Configuração</h4>
                
                <div className="flex gap-2">
                  <Input
                    placeholder="Email para teste"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="flex-1"
                  />
                  <Button onClick={handleTestEmail} disabled={isTesting} variant="outline">
                    {isTesting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Envie um email de teste para verificar se as configurações estão corretas.
                </p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SmtpSettings;
