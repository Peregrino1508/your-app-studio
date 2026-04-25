import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

const SystemReport = () => {
  const navigate = useNavigate();

  const handlePrint = () => {
    window.print();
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
        { label: "Area Publica/Privada", desc: "Mover vídeos entre áreas" },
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
    <div className="min-h-screen bg-background print:bg-white">
      {/* Header - Hide on print */}
      <header className="sticky top-0 z-40 bg-background border-b border-border print:hidden">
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
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="w-4 h-4" />
            Imprimir / Salvar PDF
          </Button>
        </div>
      </header>

      <main className="px-4 py-6 max-w-4xl mx-auto print:max-w-none print:px-8">
        {/* Title */}
        <div className="text-center mb-8 print:mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2 print:text-black">R6TubePlayer</h1>
          <p className="text-muted-foreground print:text-gray-600">Relatório Completo de Funcionalidades</p>
          <p className="text-sm text-muted-foreground mt-1 print:text-gray-500">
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
        <div className="space-y-6 print:space-y-4">
          {reportData.map((section, index) => (
            <div key={index} className="bg-card rounded-lg border border-border p-4 print:border-gray-300 print:break-inside-avoid">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4 print:text-black">
                <span>{section.icon}</span>
                {section.title}
              </h2>
              <div className="grid gap-2">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="flex gap-3 p-2 rounded-lg hover:bg-accent/50 print:p-1">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0 print:bg-red-500" />
                    <div>
                      <p className="font-medium text-foreground print:text-black">{item.label}</p>
                      <p className="text-sm text-muted-foreground print:text-gray-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-muted-foreground border-t border-border pt-6 print:text-gray-500 print:border-gray-300">
          <p className="font-medium">R6TubePlayer - Sistema de Streaming de Vídeos</p>
          <p>Desenvolvido com React, TypeScript, Supabase e Lovable</p>
        </div>

        {/* Download Instructions - Hide on print */}
        <div className="mt-6 p-4 bg-muted/50 rounded-lg print:hidden">
          <h3 className="font-medium mb-2">Como salvar como PDF:</h3>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Clique no botão "Imprimir / Salvar PDF"</li>
            <li>Na janela de impressão, selecione "Salvar como PDF" como destino</li>
            <li>Clique em "Salvar"</li>
          </ol>
        </div>

        {/* Print Button */}
        <div className="mt-6 flex justify-center print:hidden">
          <Button onClick={handlePrint} size="lg" className="gap-2">
            <Download className="w-5 h-5" />
            Baixar Relatório (PDF)
          </Button>
        </div>
      </main>
    </div>
  );
};

export default SystemReport;
