# Changelog

Todas as mudanças notáveis do projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.1.0] - 2025-01-11

### Corrigido
- Ícones de visibilidade agora mostram corretamente a área do vídeo (pública, privada ou ambas)
- Novos vídeos agora herdam a visibilidade do canal selecionado ao invés de ir direto para área privada
- Título "Gerenciar Vídeos" agora atualiza dinamicamente conforme a aba selecionada (Área Pública, Área Privada, Ambas as Áreas)

### Melhorado
- Sincronização de visibilidade entre vídeos e canais
- Feedback visual mais claro sobre qual área está sendo gerenciada

---

## [1.0.0] - 2024-12-30

### Adicionado
- Primeira versão estável do R6Tube Player
- Player de vídeo com proteção contra cliques externos
- Sistema de autenticação de usuários
- Área administrativa para gerenciamento de vídeos
- Área administrativa para gerenciamento de clientes
- Sistema de canais e inscrições
- Histórico de vídeos assistidos
- Biblioteca pessoal com likes
- Sistema de comentários
- Alternância entre área pública e privada para admins
- Splash screen personalizada
- Suporte a PWA (Progressive Web App)
- Aplicativo Android via Capacitor

### Configurações
- Configurações de plataforma personalizáveis (nome e logo)
- Tema escuro otimizado para vídeos

---

## Guia de Versionamento

### Quando incrementar cada número:

| Versão | Quando usar | Exemplo |
|--------|-------------|---------|
| MAJOR (X.0.0) | Mudanças que quebram compatibilidade, redesign completo | 1.0.0 → 2.0.0 |
| MINOR (1.X.0) | Novas funcionalidades sem quebrar o existente | 1.0.0 → 1.1.0 |
| PATCH (1.0.X) | Correções de bugs, ajustes pequenos | 1.0.0 → 1.0.1 |

### Para publicar nova versão:

1. Atualize este CHANGELOG com as mudanças
2. No Android Studio, edite `android/app/build.gradle`:
   ```gradle
   versionCode 2        // Sempre incrementar
   versionName "1.0.1"  // Nova versão
   ```
3. Gere novo APK/AAB
4. Publique na Play Store
