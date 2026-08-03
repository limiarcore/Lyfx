# Lyfx — Política de Versionamento

> [Read in English](./VERSIONING.en.md)

> Regra consolidada. Seguida por todos os contribuidores — humanos e agentes.

---

## Formato: `MAJOR.MINOR.PATCH`

### MAJOR — mudança de era do produto

Incrementa quando o produto atravessa uma fronteira irreversível:

| Gatilho | Exemplo |
|---|---|
| Deploy em produção (PostgreSQL + domínio próprio) | `1.x.x` → `2.0.0` |
| Mudança estrutural no banco que exige migração de dados dos usuários | `2.x.x` → `3.0.0` |
| Redesenho completo de arquitetura (ex: troca de framework) | qualquer `x.x.x` → `N.0.0` |

Regra prática: se o usuário precisar fazer algo além de atualizar a aplicação, é MAJOR.

---

### MINOR — nova capacidade

Incrementa quando a aplicação passa a fazer algo que antes não fazia:

| Gatilho | Exemplo |
|---|---|
| Nova página ou módulo | `/education`, `/reports` |
| Nova funcionalidade significativa em módulo existente | editor de reserva, alerta de passivo |
| Nova integração com sistema externo | importação OFX, autenticação OAuth |
| Novo campo com impacto direto em cálculo ou lógica de negócio | `reserveBalance` em Settings |

Regra prática: se o usuário ganhou algo que antes não existia, é MINOR.

---

### PATCH — manutenção

Incrementa quando o comportamento observado pelo usuário não muda, mas o código melhora:

| Gatilho | Exemplo |
|---|---|
| Correção de bug (lógica, TypeScript, UI) | `reimbursedAt` na interface, tipo literal em `useState` |
| Ajuste de segurança sem nova funcionalidade | IDOR, validação de ownership |
| Melhoria de performance sem alteração de API | otimização de query |
| Atualização de dependência sem impacto no comportamento | bump de pacote |
| Correção de documentação | atualizar descrição errada |

Regra prática: se o usuário não perceberia a diferença, é PATCH.

---

## Regra de independência de nomenclatura externa

Documentos externos — relatórios de consultores, feedbacks de analistas, arquivos de revisão pedagógica — chegam com seus próprios nomes ("Fase F", "Revisão 2", "v3 do conteúdo"). Esses nomes **não determinam** a versão do software.

A versão é definida pelo que foi **efetivamente construído**, seguindo os critérios acima.

Exemplo:
- Um documento chamado "Fase F" entregou: um campo novo com impacto em cálculo (MINOR) + correções de bug (PATCH). Resultado: MINOR vence → `1.3.1` → `1.4.0`.
- Um documento chamado "Revisão Pedagógica" que só corrige texto de documentação: PATCH → `1.4.0` → `1.4.1`.

---

## Histórico resumido

| Versão | Tipo | O que foi construído |
|---|---|---|
| `1.16.0` | MINOR | Roadmap do Studio reconstruído como quadro de fonte dupla, mais o lote de UX/segurança acumulado. CS-76: o planejamento (Backlog/Bloqueado/Em andamento) passa a viver no PostgreSQL — editável pelo dono e pelo agente, sem gerar commit — enquanto o que entrou no git é lido ao vivo do GitHub e fica travado: nova coluna **Revisão** projetada das PRs abertas e **Concluídas** lida de `origin/main` (cache de 60s, fallback para o arquivo commitado com banner de offline). Regra única: editável = ainda não virou PR. Trava aplicada no servidor (`saveKanbanBoard` recusa escrita local em CS que o GitHub já possui, com chaves normalizadas), não só na UI. Cards ganham etiqueta de origem (local/github) e link `#PR`; a promoção no merge cria o card no git e preserva checklist/comentários do planejamento como satélite read-only. Modelo `RoadmapCard`. CS-73: `roadmap-sync.yml` move o card no merge automaticamente. CS-74: cards mergeados e não lançados agrupados em "Em aberto" no topo das Concluídas. CS-72: modo assistido (somente leitura) com confirmação para destravar. CS-71: filtro por label no board. CS-49: sessão expirada redireciona para `/login` em vez de estourar tela de erro (`requireAuth` com `redirect` + guarda de open-redirect). Repositório transferido para a organização `limiarcore`. |
| `0.5.0` | MINOR | DRE com margens + Dashboard (KPI cards, Insight, trend chart) |
| `0.6.0` | MINOR | Parcelamentos: `installmentGroupId`, modal de edição em 3 modos |
| `0.7.0` | MINOR | Budget: `Settings.expectedMonthlyIncome`, alocações por categoria |
| `0.8.0` | MINOR | Score de saúde financeira: 4 dimensões, 4 perfis, gauge SVG |
| `0.9.0` | MINOR | Passivos: CRUD, método avalanche, calculadora de pagamento extra |
| `1.0.0` | MAJOR | Marco de uso próprio em produção local. Reembolsos com tracking. |
| `1.1.0` | MINOR | Isolamento multi-usuário completo. Studio aprimorado. |
| `1.2.0` | MINOR | Instituições + Alertas (4 tipos) + Perfil de endereço com ViaCEP |
| `1.3.0` | MINOR | Bens e Imóveis: imóveis, veículos, despesas associadas |
| `1.3.1` | PATCH | Auditoria de segurança e bugs (IDOR, tipos, ownership) |
| `1.4.0` | MINOR | `reserveBalance` em Settings + alerta de passivo crítico + 3 correções TS |
| `1.5.0` | MINOR | Módulo de Educação Financeira — 85 pílulas pedagógicas por perfil, quiz de fixação e streak semanal |
| `1.6.0` | MINOR | Segurança: HMAC-SHA256 na sessão, timing defense, validação de e-mail. Novas capacidades: edição inline de tags, navegação de transações por URL, "lembrar de mim" + preservação de rota. Qualidade: 9 correções de bug e UX (parcelas, validações, alertas, relatórios, sidebar, Studio) |
| `1.6.1` | PATCH | Fix: proxy.ts valida HMAC via Web Crypto API no Edge Runtime — elimina loop infinito de redirects quando cookie tem assinatura inválida |
| `1.6.2` | PATCH | Fix: lib/db.ts lê DATABASE_URL do ambiente em vez de caminho hardcoded — permite worktree de produção apontar para dev.db compartilhado |
| `1.6.3` | PATCH | Isolamento completo de bancos por ambiente: prod.db exclusivo para master, dev.db para develop. Merges preservam apontamento via .env gitignored. Documentação atualizada. |
| `1.6.4` | PATCH | Landing page: glassmorphism da navbar restaurado, seção de Pricing, textura de pontos com vignette de borda, FAQ sem layout shift, hover ciano nos links da navbar, marquee do footer atualizado, StepCards com hover animado. |
| `1.6.5` | PATCH | Landing page: seção "Sobre" com narrativa de educação financeira e easter egg f(x); "Sobre" no navbar; alinhamento 2×2 do grid com adorno ciano; travessões substituídos por vírgulas; fix do loop do marquee do footer (width:max-content). |
| `1.6.6` | PATCH | Landing page: internacionalização PT/EN/ES — seletor de idioma com bandeiras monocromáticas na navbar, terminologia financeira regionalizada (DRE / P&L / Estado de Resultados), moedas por locale (R$/$/€), detecção automática via navigator.language com persistência em localStorage. |
| `1.6.7` | PATCH | Landing page: responsividade completa (mobile/tablet/desktop/TV) — hamburger menu pill-ciano, hero padding adaptativo, Sobre em 1 coluna, features e StepCards responsivos, seta dos steps aponta para baixo no mobile, footer reorganizado. |
| `1.7.0` | MINOR | Migração de banco de dados: SQLite → PostgreSQL 18 local. schema.prisma provider atualizado, lib/db.ts sem adapter externo (singleton HMR-safe), bancos lyfx_dev e lyfx_prod criados localmente. |
| `1.7.1` | PATCH | Fix: Prisma v7 com provider=prisma-client exige adapter explícito — instala @prisma/adapter-pg + pg, lib/db.ts usa PrismaPg. |
| `1.7.2` | PATCH | Landing page: versão do footer lida dinamicamente do package.json via prop — zero manutenção manual a cada release. |
| `1.8.0` | MINOR | Studio Grupo 2: Painel dashboard (6 cards de métricas + toggles de configuração), Módulos com toggle de beta por módulo (AppConfig), Notas com toolbar Markdown + slash commands Notion-like, ERD colapsável por tabela, descrições nas tabelas do schema, seeds Full/Insider derivados de `isBeta`, banner de manutenção global, `lib/config.ts` + modelo `AppConfig` |
| `1.8.1` | PATCH | CS-15 Consistência visual: login com viewport lock (100vh), identidade rounded unificada (botões CTA → full, inputs → 12px, modais → 24px), sidebar flutuante com glassmorphism + scroll interno, modo colapsado com espaçamento uniforme, padding-top 48px no main para pílula UserMenu não sobrepor conteúdo |
| `1.9.1` | PATCH | Fix crítico: `lib/db-pills.ts` reescrito com Prisma — workaround better-sqlite3 do v1.5.0 (SQLite) causava `no such table: PillProgress` em produção após migração para PostgreSQL |
| `1.9.0` | MINOR | CS-18/CS-19 Central de notificações: model Notification, sino com badge no UserMenu, segregação alertas automáticos × notificações do sistema (fingerprint), Studio de envio por plano/usuário com histórico, AlertsView com seções distintas + Limpar tudo, banner de manutenção em pill, notificação de boas-vindas automática, Studio Painel redesenhado (2 colunas, gauges SVG RAM/Heap/CPU, métricas lastSeenAt, versionamento de branch git), correções TypeScript em GoalsView e TagPicker |
| `1.10.0` | MINOR | CS-17 Reembolso Especial: módulo corporativo completo de KM (trajetos com Google Maps arrastável, notas de combustível, despesas extras, resumo SAP, D+5 dias úteis, Transaction automática). CS-17b PDF exportável server-side com mapas embutidos, redesign visual (fundo cinza, padrão de bolinhas, header escuro, logotipo tipográfico, mini-header nas páginas 2+, resumo sem quebra de página), polyline de rota via KmPlace como fonte da verdade. bodySizeLimit 5mb para Server Actions. |
| `1.11.0` | MINOR | Lote de qualidade e segurança. CS-25: D+5 agora considera feriados nacionais via BrasilAPI (lib/holidays.ts + lib/km-utils.ts — async com fallback gracioso). CS-26: timingSafeEqual no login do Studio, cookie lyfx_admin com secure em produção, requireAdmin() em mutations de planos, getUnreadCount com session interna. CS-27: motor centralizado de alertas (lib/alert-engine.ts) — elimina duplicação entre getAlerts e syncDangerAlerts. CS-28: Promise.all em health/dashboard, timeout ViaCEP 5s, try/catch em mutations de transação. CS-29: tipagem mapTx sem any, PT_MONTHS centralizado em lib/i18n.ts, requireAuth() padronizado. CS-30: db-pills.ts removido, FK explícita KmPeriod→Transaction, SQLite movido para devDependencies. |
| `1.12.0` | MINOR | CS-32: Rate limiting + CAPTCHA Cloudflare Turnstile. Proteção de login por IP com janela deslizante configurável via Studio (threshold CAPTCHA, threshold bloqueio, janela de tempo). Integração com Cloudflare Turnstile (widget dark, bypass em dev). Modelo `LoginAttempt` no banco. CS-33: Política de senha forte com indicador visual. 5 regras obrigatórias (8+ chars, maiúscula, minúscula, número, especial). Barra de 4 segmentos com cor progressiva (vermelho → âmbar → cyan). Indicador de match em tempo real no campo de confirmação. Aplicado no cadastro e na troca de senha do perfil. |
| `1.14.1` | PATCH | Lote de manutenção pós-auditoria sistêmica. Segurança: OAuth exige `email_verified` do Google e linking Microsoft restrito ao claim `email` (preferred_username fora da equação); timeout `AbortSignal` em todos os 8 fetch externos (Google Maps/Directions, userinfo, BrasilAPI, Turnstile); sessão admin do Studio com cookie HMAC-assinado e expiração server-side (era valor estático). Arquitetura: `app/studio/actions.ts` (910 linhas) fatiado em 7 módulos por responsabilidade com barrel de compatibilidade; `execSync` isolado em `system-info.ts` com timeout 3s. Performance: 3 índices na `Transaction` (userId+date, userId+category+date, installmentGroupId); `syncDangerAlerts` com throttle 1×/5min fire-and-forget (~7 queries a menos por navegação); badge inline no layout (1 consulta de sessão a menos); `getMonthlyTrend` via groupBy no banco; `StudioLoginForm` em chunk próprio; `lastSeenAt` com throttle 60s; seed único do AppConfig; novo `lib/throttle-gate.ts`. Limpeza: deps órfãs SQLite removidas (better-sqlite3, adapter, types) e artefatos `dev.db` deletados. |
| `1.14.0` | MINOR | CS-20: Quadro Kanban de Change Specs no Studio — board estilo Trello com 4 colunas (Backlog, Em andamento, Bloqueado, Concluídas), drag-and-drop HTML5, modal de detalhes editável (título, descrição, labels, versão, commit hash, completedAt), ordenação por mais nova/antiga por coluna, persistência em `docs/cs-board.json` (sobrevive reset do banco), pré-populado com CS-01→CS-38. CS-37a: 2FA TOTP completo — setup com QR Code (otplib + qrcode), verificação de 6 dígitos, 8 códigos de backup (XXXX-XXXX-XXXX, bcrypt), cookie HMAC lyfx_2fa (5 min) entre os passos de login, desativação e regeneração de backups via perfil, 4 novos eventos no Audit Log (2fa.enabled/disabled/failed/backup_used). Tela de erro redesenhada com `lim f(t) = ∅` em display font e tela 404 com logo corrigido. |
| `1.13.0` | MINOR | CS-34: Sessões com estado no banco — invalidação server-side, view de sessões ativas no perfil, revogação individual e em lote, cookie HMAC com sessionId+userId. CS-35: Audit Log de segurança — registro de login/logout/senha/sessão, histórico no perfil do usuário e aba Segurança no Studio com filtros por usuário e evento. CS-36: OAuth Google + Microsoft — login social via Arctic (PKCE), modelo OAuthAccount, find-or-create por providerUserId/email, botões adaptativos (ativos/desabilitados conforme .env), erros via cookie flash (URL limpa). |
| `1.11.3` | PATCH | CS-31: Fundação de segurança. Proxy middleware com validação HMAC completa protegendo todas as rotas da app. 6 headers HTTP de segurança (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS, X-XSS-Protection). Página 404 customizada com identidade Lyfx (f(404) = ∄). Error boundary global sem vazar stack traces. 7 novos casos de teste no QA plan (SEC-19→SEC-25). |
| `1.11.2` | PATCH | CS-23: Docker completo com PostgreSQL containerizado. Dois grupos isolados: Dev (db-dev PG18 + lyfx-dev) e Prod (db-prod PG18 + migrate + lyfx). Stage migrator no Dockerfile (prisma db push). Volumes nomeados lyfx_dev_data / lyfx_prod_data. Fix PG18: volume em /var/lib/postgresql. Fix Docker v5: interpolação ${} com --env-file em vez de env_file para vars sem aspas. depends_on service_healthy + service_completed_successfully. |
| `1.11.1` | PATCH | CS-23: containerização Docker completa. Dockerfile multi-stage (deps → builder → runner standalone). `output: "standalone"` + `force-dynamic` em login/studio/(app)/layout para build sem banco. Fix Prisma v7: client copiado de `lib/generated/prisma` no runner. docker-compose.yml (prod, 4000) + docker-compose.dev.yml (dev, 3000) ambos com healthcheck Node.js HTTP. Scripts npm docker:*. .env.docker.example. Ambientes dev e prod migrados para Docker-first. |
| `1.15.4` | PATCH | Completa o fix da v1.15.3: o `COPY` dos arquivos falhava no build porque o `.dockerignore` excluía `docs/` e `*.md`, então `docs/cs-board.json` e `DOCUMENTATION.md` nem entravam no contexto de build (deploy da v1.15.3 quebrou no `docker build`). Adicionadas exceções `!docs/cs-board.json` e `!DOCUMENTATION.md`. Contexto de build validado antes de taggear. |
| `1.15.3` | PATCH | Fix de produção: `/studio` retornava 500 (`ENOENT /app/docs/cs-board.json`). O build standalone do Next.js não inclui arquivos lidos via `fs.readFile` com caminho computado, então `docs/cs-board.json` (Kanban) não entrava na imagem. Dockerfile agora copia explicitamente `docs/cs-board.json` e `DOCUMENTATION.md` pro runner; `getKanbanBoard` blindado contra ENOENT (retorna board vazio em vez de crashar). Primeiro bug de produção pego pela esteira de deploy automático. |
| `1.15.2` | PATCH | Fix do deploy-on-tag (v1.15.1): os passos do `deploy-prod.yml` usavam `shell: bash`, que no runner Windows resolve para o bash do WSL (`system32\bash.exe`) e falha sem distro WSL instalada. Reescritos em `shell: powershell` (Windows PowerShell 5.1, sempre presente) com checagem de `$LASTEXITCODE` por comando. Primeira release a deployar de fato pela esteira automática. |
| `1.15.1` | PATCH | CI/CD: deploy automático da produção (porta 4000) ao empurrar uma tag `v*`. Workflow `.github/workflows/deploy-prod.yml` em runner self-hosted (label `lyfx-prod`) na máquina host — checkout da tag no worktree de produção, rebuild da imagem e recriação dos containers (o serviço `migrate` aplica schema). Produção passa a rastrear a última tag de release, não o `main`-HEAD. Mantém o portão humano (taggear é decisão humana) e automatiza rebuild + restart + migrate. E7 passo 10 atualizado em `AGENTS.md` / `GIT-WORKFLOW.md`. |
| `1.15.0` | MINOR | Primeiro lote sob GitHub Flow. **Kanban v2 (CS-59):** checklists com barra de progresso, datas de início/prazo com chip de vencimento, comentários com log de atividade automático de movimentação, agrupamento por release na coluna Concluídas e filtro por label; schema v2 do board com migração v1→v2 idempotente (`lib/kanban.ts`). **Studio:** roteamento ortogonal A* das linhas do ERD (comportamento Power BI — nunca cruzam as caixas nem saem do canvas, recalculam ao arrastar; `lib/erd-router.ts`). **Processo/infra:** migração para GitHub Flow (branch única `main` + PRs, CODEOWNERS, template de PR); retrofit de testes de 0 → 90+ (44 unit, 41 integração, 5 E2E) com Vitest + Playwright e mock de APIs externas; lint restaurado como gate bloqueante; pipeline CI de 3 jobs (typecheck/lint/build, testes, E2E). **Governança:** git tags como fonte única de verdade de versão, gatilho de release proativo e reconciliação board×git (`AGENTS.md` / `GIT-WORKFLOW.md`); board reconciliado (8 cards fantasma `1.15.0` → `1.14.1`). **i18n:** todos os comentários de código traduzidos para inglês. **Docs:** versão bilíngue PT/EN de README, VERSIONING, FEATURES e DOCUMENTATION, com auditoria de fatos desatualizados contra o código real. **Fix:** datas de formulário parseadas como horário local (`lib/dates.ts`) — corrige transação do dia 1 caindo no mês anterior em UTC-3. **Planejamento:** cards CS-49→CS-59 adicionados ao board. |

---

## Próximos marcos esperados

| Versão | Tipo | Conteúdo previsto |
|---|---|---|
| `2.0.0` | MAJOR | Deploy em produção: PostgreSQL, domínio próprio, HTTPS |

---

*Este documento é a fonte de verdade para decisões de versão. Em caso de dúvida, consulte-o antes de incrementar.*
