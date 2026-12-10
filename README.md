# R6 Tube Player

Plataforma de vídeos (React + Vite + TypeScript + Tailwind/shadcn) com backend Supabase.

- **Site publicado:** https://r6-xplayer.r6conect.com.br (Hostinger, Web App ligado ao GitHub)
- **Publicação:** cada push na branch publicada (`migracao-local`) faz a Hostinger compilar e publicar de novo.

## Rodar localmente

Requisitos: Node.js LTS e [bun](https://bun.sh).

```sh
bun install
cp .env.example .env   # preencha os valores (veja os comentários no arquivo)
bun run dev            # http://localhost:8080
```

Build de produção: `bun run build` (gera a pasta `dist/`).

## Variáveis de ambiente

Veja `.env.example`. Na Hostinger, as mesmas variáveis ficam nas configurações do Web App:
`VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_PUBLIC_SITE_URL`.

## Rotas

O site é de página única (React Router). O arquivo `public/.htaccess` faz o servidor da Hostinger abrir o
`index.html` para qualquer endereço (ex.: `/auth`, `/assinar`, `/channel/...`).

## 🚀 Aplicativo Desktop (Tauri)

### Atualizações Automáticas
O aplicativo carrega o site publicado (`https://r6-xplayer.r6conect.com.br`). Toda vez que o site for
publicado de novo, o aplicativo desktop mostra as mudanças na próxima vez que for aberto, sem precisar de um
novo instalador. **Só é preciso gerar um instalador novo quando o endereço do site mudar.**

### Como Compilar para Desktop (Windows/Mac/Linux)

1. **Pré-requisitos**: Rust instalado (https://www.rust-lang.org/tools/install).
2. **Instale as dependências**:
   ```bash
   npm install
   ```
3. **Gere os ícones do aplicativo** (necessário para o primeiro build):
   ```bash
   npm run tauri icon ./public/app-icon.png
   ```
4. **Compile o aplicativo**:
   ```bash
   npm run tauri build
   ```

Os instaladores (.exe no Windows, .app no Mac, .deb no Linux) são gerados em `src-tauri/target/release/bundle/`.

Para o app Android (Capacitor), veja `BUILD_GUIDE.md`.
