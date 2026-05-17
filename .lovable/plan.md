# Plano: Sistema de Subadmins isolados

## Objetivo
Transformar o cadastro público (com pagamento Mercado Pago) em um cadastro de **subadmin**. O subadmin terá acesso a todas as funções do Painel Admin atual, mas **apenas sobre os dados que ele próprio criar** (usuários, canais, séries, vídeos, etc.). Superadmins continuam vendo tudo. Subadmins nunca enxergam dados de outros subadmins nem do superadmin.

Adicionalmente, no botão **"Todos os Usuários"** da sidebar, cada usuário ganha uma etiqueta indicando se é **Usuário normal** ou **Subadmin** (badge verde claro).

---

## Escopo cirúrgico
- **Não mexer** em layout, componentes, fluxos ou textos do painel admin existente além do necessário para escopar por `created_by`.
- **Não mexer** no fluxo de cadastro manual de usuário normal (o botão "Cadastrar Usuário" no menu lateral continua igual e cria `role = 'user'`).
- **Não mexer** em pagamentos Mercado Pago — só mudam o papel atribuído após pagamento aprovado.

---

## Mudanças no banco (migration)

1. Adicionar valor `'subadmin'` ao enum `app_role`.
2. Função helper `is_subadmin(uid)` e `is_admin_or_subadmin(uid)` (SECURITY DEFINER).
3. Em todas as tabelas onde existe `created_by` (channels, series, videos, live_streams, clients) — manter políticas atuais de admin, **adicionar políticas paralelas** para `subadmin` restritas a `created_by = auth.uid()`.
4. `user_roles`: políticas de INSERT/DELETE para subadmin **somente** quando o alvo for um usuário criado por ele (via coluna nova `user_status.created_by_admin`).
5. Em `user_status` adicionar coluna `created_by_admin uuid` (quem cadastrou esse usuário). Subadmin enxerga/aprova/edita apenas usuários onde `created_by_admin = auth.uid()`.
6. Atualizar `handle_new_user()` para preencher `user_status.created_by_admin` quando vier no metadata.
7. Webhook do Mercado Pago (`mp-webhook`): ao aprovar pagamento, em vez de só ativar usuário, atribuir role `subadmin`.

## Mudanças no frontend (mínimas)

1. **`useAuth.ts`**: novo flag `isSubadmin`. `isAdmin` continua exclusivo do superadmin. Criar `canManage = isAdmin || isSubadmin` para gating do Painel Admin.
2. **`AppSidebar.tsx`**: trocar `isAdmin` por `canManage` apenas nos itens "Criar", "Painel Admin", "Cadastrar Usuário", "Configurações de Logo", "Mercado Pago", "Todos os Usuários". Itens exclusivos do superadmin (ex.: contagem total de usuários, MercadoPagoSettings) permanecem só para `isAdmin`.
3. **`UserRegistrationAdmin`** e **edge function `admin-create-user`**: gravar `created_by_admin = caller.id` no `user_status` do novo usuário.
4. **`AllUsersAdmin.tsx`**: filtrar lista por `created_by_admin = auth.uid()` quando for subadmin; mostrar badge:
   - "Subadmin" — `bg-green-200 text-green-900` quando o user tiver role `subadmin`
   - "Usuário" — neutro quando não tiver
5. Demais componentes admin (VideoManager, ChannelManager, etc.) já consultam via Supabase com RLS — a própria RLS isola os dados, sem precisar de mudança no componente.

## Resultado
- Cliente paga → vira subadmin → acessa Painel Admin completo, mas só vê o que cadastrar.
- Superadmin continua com visão global.
- Lista "Todos os Usuários" mostra etiqueta verde "Subadmin".

Posso prosseguir com a migration e os ajustes de código?
