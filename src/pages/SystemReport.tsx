import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { jsPDF } from "jspdf";

const SystemReport = () => {
  const navigate = useNavigate();
  const [isGenerating, setIsGenerating] = useState(false);

  const generatePDF = async () => {
    setIsGenerating(true);
    
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      const contentWidth = pageWidth - margin * 2;
      let yPosition = 20;

      // Helper function to add text and handle page breaks
      const addText = (text: string, fontSize: number = 10, isBold: boolean = false, color: [number, number, number] = [0, 0, 0]) => {
        doc.setFontSize(fontSize);
        doc.setFont("helvetica", isBold ? "bold" : "normal");
        doc.setTextColor(...color);
        
        const lines = doc.splitTextToSize(text, contentWidth);
        const lineHeight = fontSize * 0.5;
        
        for (const line of lines) {
          if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, margin, yPosition);
          yPosition += lineHeight;
        }
      };

      const addSection = (title: string) => {
        yPosition += 5;
        if (yPosition > 260) {
          doc.addPage();
          yPosition = 20;
        }
        addText(title, 14, true, [220, 38, 38]);
        yPosition += 3;
      };

      const addItem = (label: string, description: string) => {
        addText(`• ${label}`, 10, true);
        addText(`  ${description}`, 9, false, [80, 80, 80]);
        yPosition += 2;
      };

      // Title
      doc.setFillColor(220, 38, 38);
      doc.rect(0, 0, pageWidth, 35, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont("helvetica", "bold");
      doc.text("R6TubePlayer", margin, 22);
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text("Relatório de Funcionalidades do Sistema", margin, 30);
      
      yPosition = 50;
      doc.setTextColor(0, 0, 0);

      // Date
      const date = new Date().toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      addText(`Gerado em: ${date}`, 9, false, [100, 100, 100]);
      yPosition += 10;

      // Authentication
      addSection("🔐 AUTENTICAÇÃO");
      addItem("Login", "Usuários podem entrar com email e senha");
      addItem("Cadastro", "Criação de novas contas");
      addItem("Logout", "Encerrar sessão");
      addItem("Roles", "Sistema de permissões (admin/user)");

      // User Types
      addSection("👤 TIPOS DE USUÁRIO");
      addItem("Admin", "Acesso total ao painel de gerenciamento");
      addItem("Usuário comum", "Visualiza área pública");
      addItem("Cliente especial", "Área privada exclusiva com conteúdo personalizado");

      // Video Management
      addSection("🎬 GERENCIAMENTO DE VÍDEOS (Admin)");
      addItem("Adicionar vídeo", "Upload via link do Google Drive");
      addItem("Editar vídeo", "Alterar título, descrição, canal, série, temporada, episódio");
      addItem("Excluir vídeo", "Remover permanentemente");
      addItem("Categorias", "Classificar vídeos por categoria");
      addItem("Área Pública/Privada", "Mover vídeos entre áreas");
      addItem("Visualizar por área", "Tabs separadas para vídeos públicos e privados");

      // Channel Management
      addSection("📺 GERENCIAMENTO DE CANAIS (Admin)");
      addItem("Criar canal", "Nome, avatar, visibilidade");
      addItem("Editar canal", "Alterar informações");
      addItem("Excluir canal", "Remover permanentemente");
      addItem("Upload de avatar", "Imagem do canal via upload");
      addItem("Visibilidade", "Público, privado ou ambos");
      addItem("Atribuir a cliente", "Vincular canal a cliente específico - todos os vídeos ficam privados");

      // Series Management
      addSection("🎭 GERENCIAMENTO DE SÉRIES/NOVELAS (Admin)");
      addItem("Criar série", "Vincular a um canal");
      addItem("Thumbnail", "Imagem da série");
      addItem("Excluir série", "Remover permanentemente");

      // Season Management
      addSection("📅 GERENCIAMENTO DE TEMPORADAS (Admin)");
      addItem("Criar temporada", "Vincular a uma série");
      addItem("Número da temporada", "Ordenação automática");
      addItem("Nome opcional", "Ex: 'Temporada Final'");

      // Client Management
      addSection("👥 GERENCIAMENTO DE CLIENTES (Admin)");
      addItem("Cadastrar cliente", "Nome, email, senha");
      addItem("Excluir cliente", "Remove acesso");
      addItem("Modo de acesso", "Ambas áreas / Só privada / Só pública");
      addItem("Atribuir canais", "Quando canal é atribuído, todos os vídeos ficam privados para o cliente");
      addItem("Contagem de vídeos", "Ver quantos vídeos o cliente tem");
      addItem("Detalhes do cliente", "Página dedicada com configurações");

      // Video Player
      addSection("🎥 PLAYER DE VÍDEO");
      addItem("Reprodução", "Suporte a Google Drive e vídeos diretos");
      addItem("Likes/Dislikes", "Reações nos vídeos");
      addItem("Compartilhar", "Copiar link ou compartilhar nativo");
      addItem("Inscrição no canal", "Se inscrever/desinscrever");
      addItem("Contador de views", "Visualizações automáticas");
      addItem("Descrição", "Exibe série, temporada, episódio");
      addItem("Comentários", "Sistema de comentários");

      // Comments
      addSection("💬 COMENTÁRIOS");
      addItem("Adicionar", "Usuários logados podem comentar");
      addItem("Editar", "Editar próprio comentário");
      addItem("Excluir", "Remover próprio comentário");

      // Subscriptions
      addSection("🔔 INSCRIÇÕES");
      addItem("Se inscrever", "Seguir canais");
      addItem("Desinscrever", "Deixar de seguir");
      addItem("Lista de inscrições", "Ver todos canais inscritos");
      addItem("Vídeos recentes", "Ver últimos vídeos dos canais inscritos");
      addItem("Navegação por canal", "Filtrar por canal inscrito");

      // History
      addSection("📖 HISTÓRICO");
      addItem("Ver histórico", "Lista de vídeos assistidos");
      addItem("Data/hora", "Quando foi assistido");
      addItem("Limpar histórico", "Apagar todo histórico");
      addItem("Assistir novamente", "Clicar para reassistir");

      // Search
      addSection("🔍 BUSCA");
      addItem("Pesquisar", "Por título ou nome do canal");
      addItem("Resultados", "Grid de vídeos encontrados");

      // Home Page
      addSection("🏠 PÁGINA INICIAL");
      addItem("Feed de vídeos", "Grid responsivo");
      addItem("Categorias", "Filtrar por categoria");
      addItem("Navegação hierárquica", "Canal → Série → Temporada → Episódios");
      addItem("Toggle Cliente", "Alternar entre área privada/pública (para clientes)");

      // PWA
      addSection("📱 PWA / INSTALAÇÃO");
      addItem("Instalar como app", "Android e iOS");
      addItem("Página de instalação", "Instruções para cada plataforma");
      addItem("Funciona offline", "Service worker habilitado");
      addItem("Ícones PWA", "192x192 e 512x512");

      // Profile
      addSection("⚙️ PERFIL");
      addItem("Ver perfil", "Nome, email, role");
      addItem("Badge admin", "Indicador visual para admins");

      // Statistics
      addSection("📊 ESTATÍSTICAS");
      addItem("Contagem de views", "Por vídeo");
      addItem("Likes/Dislikes", "Contadores atualizados");
      addItem("Inscritos por canal", "Contador de subscribers");

      // Footer
      yPosition += 10;
      if (yPosition > 270) {
        doc.addPage();
        yPosition = 20;
      }
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 8;
      addText("R6TubePlayer - Sistema de Streaming de Vídeos", 10, true, [100, 100, 100]);
      addText("Desenvolvido com React, TypeScript, Supabase e Lovable", 9, false, [150, 150, 150]);

      // Save
      doc.save("R6TubePlayer_Relatorio_Funcionalidades.pdf");
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const reportData = [
    {
      icon: "🔐",
      title: "AUTENTICAÇÃO",
      items: [
        { label: "Login", desc: "Usuários podem entrar com email e senha" },
        { label: "Cadastro", desc: "Criação de novas contas" },
        { label: "Logout", desc: "Encerrar sessão" },
        { label: "Roles", desc: "Sistema de permissões (admin/user)" },
      ]
    },
    {
      icon: "👤",
      title: "TIPOS DE USUÁRIO",
      items: [
        { label: "Admin", desc: "Acesso total ao painel de gerenciamento" },
        { label: "Usuário comum", desc: "Visualiza área pública" },
        { label: "Cliente especial", desc: "Área privada exclusiva com conteúdo personalizado" },
      ]
    },
    {
      icon: "🎬",
      title: "GERENCIAMENTO DE VÍDEOS (Admin)",
      items: [
        { label: "Adicionar vídeo", desc: "Upload via link do Google Drive" },
        { label: "Editar vídeo", desc: "Alterar título, descrição, canal, série, temporada, episódio" },
        { label: "Excluir vídeo", desc: "Remover permanentemente" },
        { label: "Categorias", desc: "Classificar vídeos por categoria" },
        { label: "Área Pública/Privada", desc: "Mover vídeos entre áreas" },
        { label: "Visualizar por área", desc: "Tabs separadas para vídeos públicos e privados" },
      ]
    },
    {
      icon: "📺",
      title: "GERENCIAMENTO DE CANAIS (Admin)",
      items: [
        { label: "Criar canal", desc: "Nome, avatar, visibilidade" },
        { label: "Editar canal", desc: "Alterar informações" },
        { label: "Excluir canal", desc: "Remover permanentemente" },
        { label: "Upload de avatar", desc: "Imagem do canal via upload" },
        { label: "Visibilidade", desc: "Público, privado ou ambos" },
        { label: "Atribuir a cliente", desc: "Vincular canal a cliente - todos os vídeos ficam privados" },
      ]
    },
    {
      icon: "🎭",
      title: "GERENCIAMENTO DE SÉRIES/NOVELAS (Admin)",
      items: [
        { label: "Criar série", desc: "Vincular a um canal" },
        { label: "Thumbnail", desc: "Imagem da série" },
        { label: "Excluir série", desc: "Remover permanentemente" },
      ]
    },
    {
      icon: "📅",
      title: "GERENCIAMENTO DE TEMPORADAS (Admin)",
      items: [
        { label: "Criar temporada", desc: "Vincular a uma série" },
        { label: "Número da temporada", desc: "Ordenação automática" },
        { label: "Nome opcional", desc: "Ex: 'Temporada Final'" },
      ]
    },
    {
      icon: "👥",
      title: "GERENCIAMENTO DE CLIENTES (Admin)",
      items: [
        { label: "Cadastrar cliente", desc: "Nome, email, senha" },
        { label: "Excluir cliente", desc: "Remove acesso" },
        { label: "Modo de acesso", desc: "Ambas áreas / Só privada / Só pública" },
        { label: "Atribuir canais", desc: "Todos os vídeos do canal ficam privados para o cliente" },
        { label: "Contagem de vídeos", desc: "Ver quantos vídeos o cliente tem" },
        { label: "Detalhes do cliente", desc: "Página dedicada com configurações" },
      ]
    },
    {
      icon: "🎥",
      title: "PLAYER DE VÍDEO",
      items: [
        { label: "Reprodução", desc: "Suporte a Google Drive e vídeos diretos" },
        { label: "Likes/Dislikes", desc: "Reações nos vídeos" },
        { label: "Compartilhar", desc: "Copiar link ou compartilhar nativo" },
        { label: "Inscrição no canal", desc: "Se inscrever/desinscrever" },
        { label: "Contador de views", desc: "Visualizações automáticas" },
        { label: "Comentários", desc: "Sistema de comentários" },
      ]
    },
    {
      icon: "💬",
      title: "COMENTÁRIOS",
      items: [
        { label: "Adicionar", desc: "Usuários logados podem comentar" },
        { label: "Editar", desc: "Editar próprio comentário" },
        { label: "Excluir", desc: "Remover próprio comentário" },
      ]
    },
    {
      icon: "🔔",
      title: "INSCRIÇÕES",
      items: [
        { label: "Se inscrever", desc: "Seguir canais" },
        { label: "Desinscrever", desc: "Deixar de seguir" },
        { label: "Lista de inscrições", desc: "Ver todos canais inscritos" },
        { label: "Vídeos recentes", desc: "Ver últimos vídeos dos canais inscritos" },
      ]
    },
    {
      icon: "📖",
      title: "HISTÓRICO",
      items: [
        { label: "Ver histórico", desc: "Lista de vídeos assistidos" },
        { label: "Data/hora", desc: "Quando foi assistido" },
        { label: "Limpar histórico", desc: "Apagar todo histórico" },
      ]
    },
    {
      icon: "🔍",
      title: "BUSCA",
      items: [
        { label: "Pesquisar", desc: "Por título ou nome do canal" },
        { label: "Resultados", desc: "Grid de vídeos encontrados" },
      ]
    },
    {
      icon: "🏠",
      title: "PÁGINA INICIAL",
      items: [
        { label: "Feed de vídeos", desc: "Grid responsivo" },
        { label: "Categorias", desc: "Filtrar por categoria" },
        { label: "Navegação hierárquica", desc: "Canal → Série → Temporada → Episódios" },
        { label: "Toggle Cliente", desc: "Alternar entre área privada/pública" },
      ]
    },
    {
      icon: "📱",
      title: "PWA / INSTALAÇÃO",
      items: [
        { label: "Instalar como app", desc: "Android e iOS" },
        { label: "Página de instalação", desc: "Instruções para cada plataforma" },
        { label: "Funciona offline", desc: "Service worker habilitado" },
      ]
    },
    {
      icon: "📊",
      title: "ESTATÍSTICAS",
      items: [
        { label: "Contagem de views", desc: "Por vídeo" },
        { label: "Likes/Dislikes", desc: "Contadores atualizados" },
        { label: "Inscritos por canal", desc: "Contador de subscribers" },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className="p-2 hover:bg-accent rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold">Relatório do Sistema</h1>
          </div>
          <Button onClick={generatePDF} disabled={isGenerating} className="gap-2">
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Baixar PDF
          </Button>
        </div>
      </header>

      <main className="px-4 py-6 max-w-4xl mx-auto">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">R6TubePlayer</h1>
          <p className="text-muted-foreground">Relatório Completo de Funcionalidades</p>
          <p className="text-sm text-muted-foreground mt-1">
            Gerado em: {new Date().toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>

        {/* Report Sections */}
        <div className="space-y-6">
          {reportData.map((section, index) => (
            <div key={index} className="bg-card rounded-lg border border-border p-4">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
                <span>{section.icon}</span>
                {section.title}
              </h2>
              <div className="grid gap-2">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="flex gap-3 p-2 rounded-lg hover:bg-accent/50">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-foreground">{item.label}</p>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-muted-foreground border-t border-border pt-6">
          <p className="font-medium">R6TubePlayer - Sistema de Streaming de Vídeos</p>
          <p>Desenvolvido com React, TypeScript, Supabase e Lovable</p>
        </div>

        {/* Download Button */}
        <div className="mt-6 flex justify-center">
          <Button onClick={generatePDF} disabled={isGenerating} size="lg" className="gap-2">
            {isGenerating ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            Baixar Relatório em PDF
          </Button>
        </div>
      </main>
    </div>
  );
};

export default SystemReport;
