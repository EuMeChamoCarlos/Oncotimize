# MEMÓRIA DO FRONT — Oncotimize

> **Agente: a memória principal do TCC é `..\oncoDoseAPI\MEMORIA.md`. Leia aquela primeiro, inteira.** Este
> arquivo guarda só o que é do frontend: escopo, fases, decisões de tela, contrato com a API e lacunas.
> Datas no formato AAAA-MM-DD.
>
> **Regra do autor: este arquivo acompanha toda mudança, na mesma conversa.** Informação nova → acrescentar.
> Nome trocado (componente, rota, tela, campo) → trocar aqui. Decisão revista → substituir. Item descartado →
> remover ou marcar. O que for do TCC ou da API vai também para a memória da API.
>
> Última atualização: 2026-12-08.
>
> **Sem dados de pacientes aqui nem na interface.** Só códigos de protocolo e prescrição.

---

## 1. Contexto

- Repositório `EuMeChamoCarlos/Oncotimize` (público), em `C:\Users\Segundo\IdeaProjects\Oncotimize`, ao lado da
  API (`..\oncoDoseAPI`, GitHub `EuMeChamoCarlos/Oncotimize-API`).
- Objetivo: um front enxuto com as telas que demonstram o trabalho na defesa (dezembro de 2026). O artigo descreve
  a arquitetura como "frontend responsivo e backend encapsulado por uma API RESTful" (Introdução); na Figura 2 o
  front ainda aparece tracejado, como trabalho futuro. Quando o front existir, a figura e a seção 3.5 devem mudar.
- Plano aprovado pelo autor em 2026-11-16.

## 2. Decisões

| Data | Decisão |
|---|---|
| 2026-11-16 | React, escolhido pelo autor. Ferramenta de build: Vite (porta 5173, já liberada no `CorsConfig` da API). |
| 2026-11-16 | Dependências: `react`, `react-dom`, `react-router-dom`. `fetch` nativo, `<input type="date">`, `Intl` para números e datas. Sem axios, sem biblioteca de componentes, sem gerenciador de estado. |
| 2026-11-16 | Uma tela por fase, uma branch por fase; o autor valida rodando localmente antes do commit. |
| 2026-11-16 | Código e textos da interface em português. |
| 2026-11-16 | A interface mostra só códigos (`PTC…`, `PRE…`), nunca nomes de paciente, mesmo os protótipos tendo nomes. |
| 2026-11-16 | Token JWT (10 h) guardado no `localStorage`; o perfil vem de `GET /api/users/me`. Um 401 leva ao login. Não há rota de logout: sair = apagar o token. |
| 2026-11-16 | **TypeScript** (escolha do autor). Versões fixas, sem `^`, todas publicadas há mais de duas semanas: `react`/`react-dom` 19.3.1, `react-router-dom` 7.18.5, `vite` 8.3.5, `@vitejs/plugin-react` 6.1.2, `typescript` 7.0.2, `@types/react`/`@types/react-dom` 19.3.0. `npm run build` = `tsc --noEmit && vite build`. |
| 2026-11-16 | **Identidade visual** (skill `frontend-design`, fase 1): tokens em `src/estilos.css`. Cores: petróleo `#123C44` (barra lateral, botões), vidro `#F5F7F7` (fundo), aço `#D2D9DB`, tinta `#1A2427` (texto), âmbar `#B8700F`/`#E0A040` (sobra, foco, item ativo). Fonte única: Atkinson Hyperlegible Next (Google Fonts), escolhida pela legibilidade de números e letras parecidas (0/O, 1/l) em doses; números tabulares. O elemento marcante é o **frasco graduado dividido em doses, com a sobra hachurada em âmbar** (login); a fase 2 reaproveita esse desenho para os frascos reais do plano. Descartados: fundo creme com serifa, cartões com sombra, rótulos em caixa-alta. |
| 2026-11-16 | Login: 401 vira "E-mail ou senha incorretos."; outros erros mostram o `detail` da API; API fora do ar → "Não foi possível falar com a API em …". Token salvo em `localStorage` (`oncotimize.token`) e em memória (quando o `localStorage` falha). Um 401 com token apaga o token e mostra "Sua sessão expirou." no login. Depois de entrar, volta à tela pedida. Ajustes da revisão independente (12 agentes, 7 achados confirmados): o login
não envia o token salvo (`semSessao`), então senha errada não derruba a sessão; cada aba fixa o token em memória e
acompanha outra aba pelo evento `storage` (sair lá → "A sessão foi encerrada em outra aba."); respostas atrasadas da
conferência inicial são ignoradas depois de um login novo (contador de geração no `AuthContext`); só o token ainda
atual é apagado num 401; título da aba por tela (`<title>` do React 19); `<main>` no login; borda dos campos com 3,4:1.
Barra lateral agrupada por setor (Farmácia: Plano do dia; Enfermagem: Agenda; Consultas: Protocolos e Prescrições); perfil exibido como "Administrador: decide planos e remarcações" ou "Consulta: só leitura". |
| 2026-11-17 | **Redesenho (pedido do autor: telas "cheias de informação", agenda "confusa"):** a agenda segue o protótipo "Agenda de hoje" e a ideia do `plano-agenda.md` da API ("agenda do dia com sugestões"): escolher o dia (campo de data nativo que abre o calendário — pedido do autor, que não queria clicar dia a dia —, setas de dia anterior/seguinte e faixa da semana com o número de pacientes por dia), ver a lista de pacientes do dia (código da prescrição, medicamentos e doses, etiqueta Apto / Não apto / Sugestão de remarcar), uma ação por paciente ("Não apto"), as sugestões pendentes do dia numa faixa com aceitar e recusar, e "Procurar remarcações nesta semana" (por medicamento) num diálogo. Saíram as abas de histórico, os formulários fixos e as tabelas. O plano do dia ficou centrado nos frascos: título "medicamento, data" com a situação, frascos com a legenda de cada paciente, "Abrir N frascos de X mg", sobra, e uma caixa "Economia no dia". Saíram a tabela "De onde sai a dose" e as barras de custo. Proposta mostrada antes como mock e aprovada ("Refazer assim"). Depois, na validação, o autor travou na faixa do não apto (a tela dizia a mesma coisa três vezes, com "PTC… nº 1" e "economia R$ 0,00"): a faixa passou a falar como a enfermagem ("PRE… não está apto (motivo). Volta sugerida: quarta-feira, 23/06."), a economia só aparece quando existe (com zero: "é o primeiro dia possível; não há outros pacientes do mesmo medicamento para dividir frasco"), o botão diz "Aceitar volta em 23/06" e o código `PTC…` saiu da tela. Limites: a linha mostra o código `PRE…` (a prescrição não traz o código do protocolo); "retorno sugerido dd/mm" só aparece quando há sugestão de retorno pendente. |
| 2026-11-17 | **Refino visual** (pedido do autor: princípios da skill `ui-ux-pro-max:ui-styling`, **sem** Tailwind, shadcn, Radix nem dependência nova; identidade mantida). Revisão das cinco telas em 1100 e 375 px, com o detector do Impeccable (`.agents/skills/impeccable`, instalado em 2026-11-17, não versionado ainda). Aplicado em `src/estilos.css`: tokens de espaço (`--e-1`…`--e-7`, escala de 4 px), tipo (`--t-base`, `--t-g` antes usado sem existir), raios (`--raio`, `--raio-pequeno`, `--raio-pilula`), verdes (`--ok`, `--ok-fundo`) e `--alvo` (44 px); `.mensagem` e `.sugestao` sem a faixa lateral de 4 px (borda inteira de 1 px no tom); título da seção do plano maior que "Abrir N frascos"; hover em setas, dias da semana, links e protocolos; seta de abrir nos protocolos; um estado desabilitado; foco em âmbar-claro sobre o petróleo; botões e campos com 44 px e filtros em largura total no celular; barra lateral compacta no celular (setores só para leitor de tela, e-mail oculto); CSS morto (`.tabela*`, `.nao-apto`) apagado e um bloco só de `@media`. No TSX: agenda com `‹ data ›` juntos e o nome do dia depois; faixa da semana mostra só o dia do mês no celular; placeholder "ex.: PTC2027-000101". Modo escuro: entrou em 2026-11-23 pelo PR #7 (fase 9). A faixa de 3 px do item ativo na barra lateral ficou (indicador de navegação). |
| 2026-11-16 | Skill `frontend-design` (instalada em `.agents/skills/frontend-design`, link para o Claude Code) usada na fase 1 (identidade visual) e na fase 2 (tela principal da defesa). Versionados: `.agents/` e `skills-lock.json`. O link `.claude/skills/frontend-design` aponta para um caminho absoluto da máquina e fica no `.gitignore`; em outra máquina, recriar com `npx skills add https://github.com/anthropics/skills --skill frontend-design`. |

## 3. Estrutura de pastas

Criada na fase 1; os itens marcados com "(fase N)" entram depois.

```
Oncotimize/
├─ CLAUDE.md  MEMORIA.md  .env.example (VITE_API_URL=http://localhost:8080)
├─ index.html  package.json  tsconfig.json  vite.config.ts (porta 5173 fixa)
├─ .claude/launch.json            servidor "front" para o painel de navegador do Claude Code
└─ src/
   ├─ main.tsx  App.tsx            rotas; telas futuras aparecem como EmBreve
   ├─ api/  cliente.ts             fetch + Bearer + ProblemDetail (ErroApi) + token
   │        auth.ts  tipos.ts      (otimizacoes, agenda, consultas: fases 2 a 5)
   ├─ auth/                        AuthContext (useAuth: usuario, ehAdmin, entrar, sair), RotaProtegida
   ├─ componentes/Layout.tsx       barra lateral (marca, telas por setor, sessão e Sair)
   ├─ paginas/                     Login, PlanoDoDia, Agenda, Protocolos, Prescricoes
   └─ estilos.css                  tokens e estilos (util/formatos com Intl: fase 2)
```

## 4. Fases

| Fase | Branch | Tela | Situação |
|---|---|---|---|
| 0 | `docs/memoria-e-claude` | `CLAUDE.md`, `MEMORIA.md`, `.gitignore` e a skill `frontend-design` (`.agents/`, `skills-lock.json`) | validada e commitada (`e584d87`) em 2026-11-16; em 2026-11-17 o `main` (só com a fase 0, autorizado pelo autor para inicializar o repositório vazio) e as branches `docs/memoria-e-claude`, `feature/login`, `feature/plano-do-dia` e `feature/agenda` foram enviados ao GitHub; daqui em diante o `main` só recebe por PR |
| 1 | `feature/login` | Vite + login + layout + rota protegida | implementada em 2026-11-16 (build ok; testada no navegador contra a API local: erro de senha, login, recarregar, token inválido, volta à tela pedida, sair, 375 px); validada pelo autor e commitada em 2026-11-16 na `feature/login` (sem push; falta levar ao `main`) |
| 2 | `feature/plano-do-dia` | Plano do dia (farmácia): filtro por medicamento e data na URL (`?medicamento=&data=`), tabela das prescrições do dia com a origem de cada dose, barras de custo (por paciente × com o plano) e economia, frascos desenhados com uma faixa por prescrição e a sobra em âmbar, gerar/confirmar (diálogo)/recusar (diálogo com motivo) só para ADMIN | implementada em 2026-11-17 a partir da `feature/login`; build ok; testada no navegador só como perfil de consulta (Paclitaxel 01/03/2027). O agente não testou as ações de ADMIN (a promoção do usuário de teste foi bloqueada); revisão independente com 13 achados confirmados e corrigidos; validada pelo autor e commitada em 2026-11-17 na `feature/plano-do-dia` (sem push). Precisa da API nas branches `feature/listar-otimizacoes` + `feature/prescricoes-do-dia` (ou no `master` depois do merge) |
| 3 | `feature/agenda` | Agenda do dia (redesenhada em 2026-11-17, ver Decisões): faixa da semana (aplicações por dia), linhas = aplicações agendadas no dia (`GET /api/aplicacoes?data=`, rota nova da API) com o status da prescrição de cada uma (`GET /api/prescricoes?data=`); aplicação sem prescrição ("Aguardando prescrição", ex.: chegou por remarcação) e não apto remarcado ("Remarcada para dd/mm", no dia da avaliação, sem ação) aparecem com nota — o autor não achava a remarcação aceita quando a agenda era montada pelas prescrições; "Não apto" → data mínima + motivo → `POST /api/aplicacoes/{id}/remarcacao` (o 422 "sem dia de retorno" vira aviso com "Tentar outra data mínima"), sugestões pendentes do dia com aceitar/recusar, "Procurar remarcações nesta semana". Junto: erros mostram só o `motivo=` do detail e, nos 400, a mensagem do campo (`cliente.ts`); o plano do dia foi enxugado e avisa quando inclui paciente que deixou de ser apto. Revisão do redesenho (19 agentes, 12 achados confirmados, 11 corrigidos no front): recusar o retorno de um não apto avisa "continua não apto, ainda sem data de volta" e oferece "Tentar outra data mínima"; a sugestão mostra o código `PRE…` da lista junto com o `PTC…`; falha de carga não diz "nenhum paciente"; `?dia=` inválido volta para hoje; mensagens em região viva; lista mantida na recarga (foco do teclado); data anunciada ao trocar o dia; dias da faixa com `aria-label`; etiqueta quebra a linha em 375 px. O 12º é da API (não apto emitido antes do dia da aplicação aparece no dia da emissão), já registrado como limitação na memória da API | implementada em 2026-11-17 a partir da `feature/plano-do-dia`; build ok; testada no navegador como perfil de consulta. Revisão independente: 10 achados confirmados e corrigidos — o principal: "Sugerir retorno" numa não apta antiga agia sobre a data atual da aplicação (já remarcada) e tirava o paciente do dia novo sem avaliação; o botão saiu da lista e a nova tentativa só existe logo depois de um 422, para a mesma prescrição. Também: motivo zerado ao abrir cada diálogo, motivo só com espaços barrado no diálogo, 400 de validação mostra a mensagem do campo (`cliente.ts`, vale para todas as telas), listas não ficam presas em "Carregando" depois de erro. Na API (commit novo na `feature/nao-apto-marca-prescricoes`): as sugestões pendentes expiram também no 422 sem dia de retorno. Validada pelo autor pela tela e commitada em 2026-11-17 na `feature/agenda` (sem push) |
| 4 | `feature/consulta-protocolos` | Protocolos e aplicações (só leitura): filtro por medicamento (na URL) e por código; uma linha por protocolo (código, medicamentos e doses, "N de M realizadas", próxima data); ao abrir (`<details>`), as aplicações com ciclo/dia, data agendada (link para a agenda do dia), nota de remarcação com a data prevista e o motivo, e a situação | implementada em 2026-11-17 a partir da `feature/agenda`; build ok; conferida no navegador (29 protocolos; `PTC2027-000101` mostra a aplicação 1 remarcada para 23/06 e as seguintes nas datas originais); validada pelo autor e commitada em 2026-11-17 (sem push) |
| 5 | `feature/consulta-prescricoes` | Prescrições (só leitura): filtro por dia (calendário) e medicamento, na URL; uma linha por prescrição, agrupando as linhas do mesmo código (AC), com medicamentos e doses, situação, data de emissão quando diferente do dia e aviso de prescrição sem aplicação; link para a agenda do dia. Sai o componente `EmBreve` (todas as telas existem). Na validação o autor digitou o ano e a tela filtrou "01/03/0027" (cada tecla virava filtro): novo `componentes/CampoData.tsx` (só avisa a tela com ano entre 2000 e 2100), usado também na agenda e no plano do dia | implementada em 2026-11-17 a partir da `feature/consulta-protocolos`; build ok; conferida no navegador (01/03/2027: 5 prescrições, ACs agrupados); validada pelo autor e commitada em 2026-11-17; PRs mesclados em 2026-11-17 (front #1–#5, `main` em `86eb121`; API #31–#35, `master` em `97c440f`) |
| 8 | `feature/plano-do-dia-painel` | **Plano do dia vira painel** (pedido do autor, 2026-11-18): data no topo (setas de um dia + `CampoCalendario`, o mesmo da agenda); resumo do dia (custo, sem compartilhar, economia e %, frascos, pacientes, sobra) que segue o filtro; filtro por medicamento em botões (multisseleção, `?medicamentos=a,b`; "Todos" = vazio); um cartão por medicamento com etiqueta (Prévia / Aguardando confirmação / Confirmado / Recusado · nova prévia), mini desenho dos frascos (`FrascoDoPlano compacto`), custo e economia; "Ver detalhes" (`?aberto=id`) abre no cartão o detalhe antigo (`componentes/DetalheDoPlano.tsx`: tabela, frascos grandes, gerar/confirmar/recusar) e cada ação recarrega o painel. O cartão usa o plano gravado (confirmado ou o mais recente) e, sem ele ou se recusado, a prévia da API (`GET /api/otimizacoes/previa?data=`). `?medicamento=` antigo vira filtro e abre o cartão | implementada em 2026-11-18 a partir da `feature/busca-todos-medicamentos`; `tsc` ok; conferida no navegador (01/03/2027: 5 cartões, R$ 1.509,36 × 2.115,41, filtro Metotrexato → R$ 112,80, detalhe abre, dia seguinte só Paclitaxel, 1200 e 375 px sem rolagem horizontal). Gerar/confirmar/recusar não foram clicados pelo agente (gravam). Commitada (`7072b0e`) e enviada em 2026-11-18 com as fases 6 e 7 no PR https://github.com/EuMeChamoCarlos/Oncotimize/pull/6 (para o `main`; depende do PR #37 da API); **mesclado no `main`** (`fea3804`) |
| 7 | `feature/busca-todos-medicamentos` | Agenda: "Procurar remarcações nesta semana" busca em **todos os medicamentos** de uma vez, sem o diálogo de escolha (pedido do autor, 2026-11-18); a mensagem lista as remarcações ("Encontramos N remarcações que economizam R$ X nesta semana: PTC… nº n, de seg 21/06 para ter 22/06…"). **Cabeçalho da agenda refeito (pedido do autor, 2026-11-18):** no lugar da data do dia, o intervalo da semana ("20/06 a 26/06/2027") como botão que abre o calendário nativo (`input type=date` escondido + `showPicker`, que exige clique real); as setas andam **uma semana** mantendo o dia da semana; saiu o nome do dia ao lado (o anúncio da semana ficou só para leitor de tela, `.so-leitor`); a busca virou **botão principal** "Buscar remarcações da semana" entre a faixa dos dias e a lista (só ADMIN). A faixa continua contando pacientes (aplicações) por dia | implementada em 2026-11-18 a partir da `feature/refino-visual`; `tsc` ok; conferido no navegador em 584 e 1200 px (setas 21/06 → 28/06 e volta, calendário pula para 01/03, sem rolagem horizontal, sem erros no console; o calendário aberto não aparece no print). O clique em "Buscar" grava sugestões e ficou para o autor. Precisa da API na `feature/busca-todos-medicamentos` (`medicamentoId` opcional) |
| 6 | `feature/refino-visual` | Refino visual das cinco telas (princípios da skill `ui-ux-pro-max:ui-styling`, sem trocar a tecnologia; ver Decisões, 2026-11-17) | implementado em 2026-11-17 a partir do `main`; build ok; conferido no navegador em 1100 e 375 px como perfil de consulta (botões de ADMIN e diálogos não vistos pelo agente); validado pelo autor, commitado e enviado ao GitHub em 2026-11-17; entrou no `main` pelo PR #6 |
| 9 | `feat/acessibilidade-tema-escuro-mobile` | **Acessibilidade, tema escuro e celular** (contribuição do usuário git `pedinhow`, 2026-11-22): `src/util/tema.ts` (preferência claro/escuro no `localStorage`, chave `oncotimize.tema`, padrão claro); botões de sol e lua na barra lateral (`Layout.tsx`); script em `index.html` aplica o tema antes da primeira pintura; cores do tema em `:root[data-tema='escuro']` no `estilos.css`, e as cores das prescrições (`CORES`) viraram tokens `--cor-dose-1..8`; na faixa da semana da agenda, o `aria-label` virou texto `.so-leitor`. Sem dependência nova | PR #7 mesclado pelo autor no `main` em 2026-11-23 (`e970f1e`); build ok no `main` local; tema escuro e celular não conferidos pelo agente |

| 10 | `feature/nome-generico` | **Nome tirado da interface** (pedido do autor, 2026-11-30: o nome Oncotimize é do trabalho da mestranda Melissa e não pode ser usado): "Oncotimize" → "Agenda de Quimioterapia" no `<title>` do `index.html` e das telas, na marca da barra lateral e do login; lema e legenda do login falam da agenda (antes descreviam a escolha de frascos); comentário do `estilos.css`. Ficaram de propósito (não aparecem para o usuário): chaves `oncotimize.token`/`oncotimize.tema` do `localStorage` (trocar desconectaria quem está logado), `name` do `package.json`, nome do repositório e da pasta | implementada em 2026-11-30 a partir do `main`; build ok; conferida no navegador (login e agenda mostram "Agenda de Quimioterapia"); usada na captura da Figura 3 do artigo; commitada em 2026-11-30 a pedido do autor (`a1dae1a`); vai para o `main` junto com a fase 11, no PR #8. O `.claude/launch.json` (não versionado) ganhou o servidor "api" (sobe a API com o perfil dev; precisa do Postgres ligado) |
| 11 | `feature/painel-inicio` (a partir da `feature/nome-generico`) | **Início: painel da agenda** (recomendação do Prof. Gadelha; decisão do autor, 2026-11-30: **só a agenda**, porque a economia dos planos de fracionamento é do trabalho da Melissa). Rota `/` (antes redirecionava ao plano do dia), item "Início" no grupo "Visão geral" da barra lateral (`NavLink end`). Seletor "Até" (`?ate=`, padrão hoje; com os dados de teste, usar 2027) e botão "Hoje". Cartões (`painel-resumo`): economia estimada das remarcações aceitas em 30 dias e no ano, taxa de aceite em 30 dias (aceitas ÷ decididas), retornos de não apto aceitos em 30 dias, aplicações na semana. Gráfico de barras em CSS (6 semanas, domingo a sábado) e lista "Aguardando decisão" (até 5 sugestões pendentes, link para a agenda no dia de origem). **O período segue a data da aplicação (`origem`), não o dia da decisão.** Dados: `GET /api/agenda/sugestoes?status=ACEITA|RECUSADA|SUGERIDA&size=2000` (somados no navegador; `listarSugestoes` ganhou o parâmetro `tamanho`) e `GET /api/aplicacoes?data=` nos 7 dias. Funções de data (`paraData`, `paraIso`, `somarDias`, `semanaDe`) passaram da `Agenda.tsx` para `util/formatos.ts` | implementada em 2026-11-30; build ok; conferida no navegador: banco real (21/06/2027: zeros, 1 pendente R$ 79,89, 10 aplicações), contas com respostas simuladas no navegador (30 dias R$ 120 / ano R$ 170 / aceite 66,7% / 1 retorno / barras 100 e 20, todos como esperado), 375 px sem rolagem horizontal, tema escuro; validada pelo autor e commitada em 2026-11-30 na `feature/painel-inicio` (`4eb8382`, com a troca de nome `a1dae1a`); PR https://github.com/EuMeChamoCarlos/Oncotimize/pull/8 aberto em 2026-11-30 para o `main` (sem CI). Limite: acima de 2.000 sugestões por situação o painel subconta (rota de resumo na API se crescer) |
| 12 | `feature/agenda-sugestoes-visual` (a partir do `origin/main`, depois do PR #8) | **Sugestões da agenda mais enxutas** (pedido do autor, 2026-12-01: "muitos dados jogados para o usuário, com pouco destaque no que importa"). Resultado de "Buscar remarcações da semana": saiu o parágrafo com a lista; entrou o painel `.resultado-busca` com a economia total em destaque, a quantidade, e uma linha por remarcação (`PTC… nº n`, `seg 12/04 → ter 13/04`, economia), da maior para a menor; clicar abre o dia de origem (linha do dia aberto destacada); as linhas vêm das pendentes, então as decididas somem ("N já decididas"); o painel some ao trocar de semana. Nenhuma remarcação → aviso como antes. Cartões do dia: a explicação aparece uma vez no cabeçalho ("N sugestões para este dia"); cada cartão tem o código, `origem → destino` (ou "Volta sugerida" e o motivo no não apto), a economia em destaque à direita e os botões; sem economia: "primeiro dia possível, sem frasco para dividir". Só visual: nenhuma rota nova | implementada em 2026-12-01; build ok; conferida no navegador com o admin de teste (12/04/2027: 2 cartões; painel visto com a chamada de gerar interceptada no navegador, sem gravar; 375 px sem rolagem horizontal; tema escuro); validada pelo autor em 2026-12-01 ("agora melhorou"); commitada (`667faaa`) e mesclada no `main` pelo PR https://github.com/EuMeChamoCarlos/Oncotimize/pull/9 (`d71afc9`), a pedido do autor |
| 13 | `feature/plano-modelo-ativo` (a partir do `origin/main`, depois do PR #9) | **Plano do dia com o modelo ativo** (pedido do autor, 2026-12-01, depois de trocar a API para o Gê: o painel de 01/03/2027 somava R$ 1.415,40, mistura de 4 planos gravados pelo solver antigo com 1 prévia do Gê). O modelo ativo é o da prévia (`plano.modelo`, a API sempre calcula a prévia com o modelo configurado). Linha "Calculado com o modelo de Gê et al. (2023)." entre o resumo e os filtros (`nomeDoModelo` em `util/formatos.ts`: `ge`, `silva`, `null` = "modelo anterior"). Plano gravado **não confirmado** (aguardando ou recusado) de outro modelo é deixado de lado: o cartão mostra a prévia do modelo ativo e o detalhe avisa ("Há um plano não confirmado calculado com …; gere o plano de novo") e oferece "Gerar plano" em vez de confirmar o antigo. Plano **confirmado** de outro modelo continua valendo, com o nome do modelo na linha do cartão. `Otimizacao` ganhou `modelo` em `api/tipos.ts`. Junto, a pedido do autor, foram apagados do banco de desenvolvimento os 5 planos não confirmados de 01/03/2027 do solver antigo (sobrou 1, Carboplatina em 12/04/2027, usado para conferir o aviso) | implementada em 2026-12-01; build ok; conferida no navegador: 01/03/2027 = R$ 1.259,00 (Gê, 40,5%), cinco cartões em Prévia; 12/04/2027 Carboplatina = Prévia + aviso no detalhe; depois, com a API de volta ao Silva, 01/03/2027 = R$ 1.525,38 (27,9%), cinco cartões em Prévia, mesmo com 3 planos de Carboplatina gerados pelo autor com o Gê (2 aguardando, 1 recusado: antes do ajuste o recusado deixava a etiqueta "Recusado"); validada pelo autor, commitada (`2d869a4`) e PR https://github.com/EuMeChamoCarlos/Oncotimize/pull/10 aberto e mesclado no `main` em 2026-12-01 (`5370d34`) |
| 14 | `feature/ajustes-figura-ge` (a partir do `origin/main`, depois do PR #10) | **Ajustes vistos na Figura 3 e no desenho do Gê** (2026-12-01): (a) no painel da busca, a coluna do valor tem largura fixa (`8rem`): cada linha é um grid próprio e a coluna das datas desalinhava quando o valor era mais largo; (b) no detalhe do plano, a linha de base passou a dizer "com frascos separados por paciente" (era "um frasco por paciente", errado para dose maior que o frasco) e, com o Gê, entra a nota "o custo conta só a parte usada de cada frasco: os N mg de sobra não entram" (sem ela, "abrir 3 frascos de 450 mg" e R$ 518,01 não fecham: 3 frascos custam R$ 624,39). Desenho do Gê conferido: dose dividida em dois frascos aparece com a mesma cor nos dois (Carboplatina 01/03/2027, plano gravado com o Gê, visto com a prévia marcada como `ge` no navegador, sem gravar). **Figura 4 da V1.4 do artigo:** `Arquivos TCC\Figura 4 - Tela da agenda, modelo de Silva (2026-12-01).png`; a Figura 5 é o plano do dia de 01/03/2027 com o Silva (`Figura 5 - Plano do dia, modelo de Silva (2026-12-01).png`) (terça 13/04/2027 depois de "Buscar": R$ 703,57 em 7 remarcações; 3 cartões do dia; escala 2, área principal; a quarta 14/04 tinha um cartão pendente de uma busca de 30/11) | implementada em 2026-12-01; build ok. Sem commit |

## 5. Contrato com a API, por tela

Fonte da verdade: `..\oncoDoseAPI\src\main\java\br\edu\ufersa\pw\agendaoncologica\application\api` (pacote renomeado em 08/12). Listas vêm como
`PagedModel` (`content` + `page {size, number, totalElements, totalPages}`; `?page=&size=&sort=`). Toda escrita de
domínio (otimizações, agenda, aplicações, prescrições, protocolos, medicamentos, frascos) exige ADMIN; as exceções são
`POST /api/users` (público) e `DELETE /api/users/me` (qualquer autenticado), que o front não usa. Erros de negócio
(`DomainException` fora da lista de 400) voltam como 422.

### Fase 1 — Login
- `POST /api/auth/login` `{username, password}` → 200 `{token}`. Credencial errada → 401 `ProblemDetail`; campo em
  branco → 400.
- `GET /api/users/me` → `{id, username, name, role}`. `role` vale `"ADMIN"` ou `"USER"`, sem o prefixo `ROLE_`
  (o prefixo só existe na authority interna do Spring). `name` pode vir `null` (usuário sem perfil).
- Pública: só `POST /api/auth/login` (desde 2026-11-17, PR #36 da API: `POST /api/users` exige ADMIN, `GET
  /api/medicamentos` exige token e o login tem limite de 10 tentativas por minuto por IP, depois 429).

### Fase 2 — Plano do dia
- `GET /api/medicamentos` → `{id, nome, codigoInterno}`.
- `GET /api/medicamentos/{id}/frascos` → `{id, medicamentoId, volumeMg, custo, quantidadeEstoque, descricaoTasy}`
  (para dar nome aos frascos do plano).
- `GET /api/prescricoes?data=&medicamentoId=` → `{id, codigoPrescricao, medicamentoId, doseMg, status (APTO|NAO_APTO),
  dataPrescricao, aplicacaoId}`: os pacientes do dia. A otimização usa só os APTO.
- `POST /api/otimizacoes` `{medicamentoId, data}` → 201 + `OtimizacaoResponse`: `{id, medicamentoId, data, status
  (CONCLUIDA|CONFIRMADA|RECUSADA), modelo, confirmadaEm, recusadaEm, recusadaPor, motivoRecusa, custoOtimizado,
  custoSemCompartilhamento, economia, desperdicioMg, frascosAbertos[{apresentacaoId, volumeMg, custo, numeroFrasco}],
  alocacoes[{codigoPrescricao, apresentacaoId, numeroFrasco, fracao, volumeMg}]}`. Sem prescrição APTO → 404;
  estoque insuficiente → 422. O enum `StatusOtimizacao` também declara `INFACTIVEL` e `ERRO`, que nenhum código
  atribui hoje; o front deve tolerá-los. **`modelo`** (desde 2026-12-01):
  nome do modelo que gerou o plano (`"ge"` ou `"silva"`; `null` nos planos antigos). No `master` da API desde o PR #38 (`27e992c`). Com o `ge` o custo é fracionário
  (paga só a fração usada de cada frasco) e as frações das alocações podem não fechar frascos inteiros; com o `silva`
  cada resto de dose sai de um único frasco. Fase 2 da nova direção: mostrar o modelo ativo e conferir as frações.
- `GET /api/otimizacoes/{id}`.
- `GET /api/otimizacoes?data=` sem `medicamentoId` (desde 2026-11-18): todos os planos do dia.
- `GET /api/otimizacoes/previa?data=` (desde 2026-11-18, só leitura) → `[{medicamentoId, plano (OtimizacaoResponse com
  id null) | null, problema | null}]`, um item por medicamento com paciente APTO no dia, em ordem de nome.
- `PUT /api/otimizacoes/{id}/confirmacao` (idempotente; baixa o estoque) e `PUT /api/otimizacoes/{id}/recusa`
  `{motivo?}` (confirmado não se recusa; recusado não se confirma → 422).

### Fase 3 — Agenda
- `GET /api/agenda/sugestoes/previa?medicamentoId=&inicio=&fim=` → `{medicamentoId, inicio, fim, ganhoTotal, tempoMs,
  sugestoes[{aplicacaoId, codigoProtocolo, numero, origem, destino, ganho}]}` (não grava nada).
- `POST /api/agenda/sugestoes` `{medicamentoId?, inicio, fim}` → 201 + lista de `SugestaoResponse`. Sem
  `medicamentoId` (desde 2026-11-18), todos os medicamentos num só planejamento; vale também para a prévia.
- `GET /api/agenda/sugestoes?status=` (SUGERIDA|ACEITA|RECUSADA|EXPIRADA) → `SugestaoResponse {id, aplicacaoId,
  codigoProtocolo, numero, tipo (AGENDA|NAO_APTO), origem, destino, economiaEstimada, motivoRemarcacao, status,
  geradaEm, decididaEm, decididaPor, motivoDecisao}`. Sem filtro por medicamento: o filtro fica no front.
- `PUT /api/agenda/sugestoes/{id}/aceite` e `.../{id}/recusa` `{motivo?}` (até 500 caracteres). O aceite remarca a aplicação na
  mesma transação e expira as outras sugestões pendentes dela; falha se a data agendada mudou desde a sugestão.
- Não apto: `POST /api/aplicacoes/{aplicacaoId}/remarcacao` `{dataMinima, motivo}` → 201 + sugestão `NAO_APTO`
  (busca o melhor dia nos 14 dias após a data mínima). A aplicação vem do `aplicacaoId` da prescrição do dia.
  A data mínima tem de ser depois da data agendada; a aplicação tem de estar AGENDADA.

### Fases 4 e 5 — Consultas
- `GET /api/protocolos?medicamentoId=` e `GET /api/protocolos/{id}` → `{id, codigoProtocolo, medicacaoSubtipo, grupo,
  dataInicio, ciclos, diasIntervalo, intervaloMinimoDias, totalAplicacoes, medicamentos[{medicamentoId, doseMg, via,
  diasAplicacao}], aplicacoes[{id, protocoloId, numero, cicloNumero, diaCiclo, dataPrevista, dataAgendada, dataReal,
  diasAntes, diasDepois, inicioJanela, fimJanela, status (AGENDADA|REALIZADA|CANCELADA), motivoAlteracao}]}`.
  Não há rota de listagem de aplicações: elas vêm dentro do protocolo.
- `GET /api/prescricoes?data=&medicamentoId=` e `GET /api/prescricoes/{id}`.

As respostas trazem só os ids de medicamento e de apresentação. O front completa os nomes com as listas de
medicamentos e de frascos.

## 6. Lacunas da API

| | Lacuna | Efeito no front | Situação |
|---|---|---|---|
| a | Não há `GET /api/otimizacoes?medicamentoId=&data=`; cada `POST` cria um plano novo | ao recarregar, o front não acha o plano do dia (nem se já foi confirmado), e cada "Gerar" duplica o plano | **resolvida** (2026-11-17, API `39cc212` na `feature/listar-otimizacoes`, sem push; a fase 2 precisa da API rodando nessa branch ou no `master` depois do merge): `GET` paginado, mais recente primeiro; `POST` dá 409 se o dia já tem plano CONFIRMADO. **Na fase 2, o front abre o item CONFIRMADA da lista, se houver; senão, o mais recente** (um CONCLUIDA criado antes da confirmação de outro pode vir no topo) |
| b | `POST /api/aplicacoes/{id}/remarcacao` não marcava as prescrições da aplicação como `NAO_APTO` | a otimização do dia ainda contaria o paciente | **resolvida na API** (2026-11-17, branch `feature/nao-apto-marca-prescricoes`, commit `9959539`, validada no Postman): a remarcação marca as linhas APTO da aplicação como NAO_APTO na mesma transação (data de emissão mantida); 422 se já há preparo confirmado; sem dia de retorno, 422 mas o não apto fica gravado; confirmar plano com prescrição não apta dá 422 "otimize de novo". **Na fase 3/2 do front:** um plano que inclui prescrição que virou não apta deve aparecer com aviso "gere de novo" (a tabela hoje diz "Fica fora do plano") |
| c | **Datas diferentes para "prescrição do dia"** (achado da revisão da fase 2): `GET /api/prescricoes?data=` filtra por `dataPrescricao`; o `OtimizarDiaUseCase` (`PrescricaoRepository.buscarDoDia`) usa a `dataAgendada` da aplicação (e `dataPrescricao` só sem aplicação). Aceitar uma remarcação muda só a `dataAgendada` | depois de uma remarcação, a tabela mostra pacientes diferentes dos que entram no plano | **resolvida na API** (decisão do autor em 2026-11-17: "listagem como o solver"; branch `feature/prescricoes-do-dia`, a partir da `feature/listar-otimizacoes`): `?data=` agora segue a data agendada da aplicação para as APTO (igual ao `buscarDoDia`) e a `dataPrescricao` para as NAO_APTO e o legado (o não apto fica no dia em que foi avaliado). A `dataPrescricao` continua sendo a data de emissão. No front, um código que só aparece no plano (plano gerado antes de a aplicação sair do dia) entra na tabela como "Saiu deste dia depois do plano; gere de novo" |
| — | Economia negativa possível: a linha de base "sem compartilhar" resolve cada paciente com o estoque cheio, ignorando o que os outros consomem | com estoque curto, a economia pode vir negativa | o front mostra "O plano custa X a mais que a linha de base…"; avaliar na API se a linha de base deve respeitar o estoque (afeta a métrica do artigo) |
| — | CORS | já libera `localhost:5173` e `3000` | ok, nada a fazer |
| — | Nomes de medicamento e frasco ausentes nas respostas; sugestões sem filtro por medicamento | resolvido no front | sem mudança na API |

**Base das lacunas (2026-11-17):** a `feature/entidades-sem-setters` foi mesclada no `master` da API (PR #30, `40bca50`).
Ela só tirou setters; **não** resolve (a) nem (b). As branches das lacunas partem desse `master`.

## 7. Protótipos do autor (`Downloads\Oncotimize.pdf`, feitos às pressas)

Lidos só como texto (o PDF não pôde ser renderizado como imagem na máquina). Telas: login ("Entrar no sistema",
usuário institucional), "Pacientes do dia" (enfermagem: agendados, atendidos, ausentes, intercorrências), "Frascos do
dia" / "Plano de abertura" (farmácia: frasco, medicamento, volume, pacientes, uso previsto, ações), modal "Atender
prescrição", administração de permissões e relatórios. Layout: barra lateral (Pacientes, Frascos, Relatórios,
Administração), cabeçalho com usuário e perfil.

- **Fica:** login; barra lateral + cabeçalho com usuário e perfil; "Plano de abertura" vira o plano do dia; a lista de
  prescrições do dia (APTO/NÃO APTO) entra no plano do dia.
- **Sai:** presença, ausência e intercorrência (não existem na API; a intercorrência é trabalho futuro); "Usar amanhã"
  e "Cancelar uso de sobra" (reaproveitamento entre dias fora do escopo, decisão de 16/11); administração; relatórios;
  "Esqueci minha senha"; nomes de pacientes.

## 8. Como ver os dados do seed (API com o perfil `dev`)

Seed refeito em 2026-11-17/18 com os frascos e preços reais (R$) da farmácia da LMECC (API `feature/dados-farmacia`,
`6565e0a`); o banco local foi recriado do zero.
- Plano do dia: **2027-03-01**, 5 medicamentos (Paclitaxel, Carboplatina, Ciclofosfamida, Doxorrubicina, Metotrexato);
  o PTC2027-000006 (AC) é não apto. Ex.: Paclitaxel R$ 239,67 × 399,45 sem compartilhar.
- Agenda: semana de **2027-06-21**: 1 paciente em 21/06 (PTC2027-000110 nº 3, janela +1) e 9 em 22/06; a busca sugere
  juntá-lo a 22/06 (R$ 79,89). A semana de 01/03 não tem sugestões (janelas zero).
- **Volume real simulado (2026-11-19, API `feature/simulacao-experimentos`, seed `afterMigrate__seed_sintetico_simulacao.sql`):**
  semana de **2027-04-12 a 16**, com ~137 aplicações (cerca de 45 doses dos 5 medicamentos IV por dia, o volume típico de
  135 preparos/dia informado pela farmácia); protocolos `PTC2027-001001..` (grupo "Simulação"), prescrições
  `PRE2027-001001..` só nessa semana, janela de ±1 dia (a busca de remarcações da semana tem o que sugerir). As semanas
  de 15/03 a 14/05 mostram as aplicações vizinhas na agenda, sem prescrição. O seed eleva o estoque para 200 frascos.
  Bom para testar o painel do plano do dia e a agenda com muitos pacientes.
- Usuários: `admin@agenda.test` (ADMIN, do seed desde 08/12; senha no comentário do seed) e a conta do autor. O
  banco local ainda tem o `admin@oncotimize.test` do seed antigo. O `teste.front@oncotimize.test` deixou de existir
  com a recriação do banco.
- **Figura 4 da V1.6 do artigo (08/12), agenda com a estimativa própria** (API `feature/agenda-estimativa-propria`, sem
  commit; front sem mudança): semana 11–17/04/2027, quarta 14/04 depois de "Buscar remarcações da semana" →
  "R$ 657,65 de economia prevista com 6 remarcações", 3 sugestões da quarta (R$ 79,89, R$ 149,70, R$ 208,13). Captura
  pelo Chrome DevTools (viewport 1280 × 1300, escala 2), recortada na área principal:
  `Arquivos TCC\Figura 4 - Tela da agenda, estimativa própria (2026-12-08).png`.
- **Sem o serviço do Postgres** (ligá-lo exige administrador): dá para subir um cluster temporário com os binários
  instalados (`initdb --auth=trust` numa pasta temporária, `pg_ctl ... -o "-p 5433 -c listen_addresses=localhost"`,
  `createdb onco_dose`) e a API com `DB_URL=jdbc:postgresql://localhost:5433/onco_dose`; o Flyway do perfil dev cria o
  esquema e o seed. Foi uma entrada temporária `api-temp` no `.claude/launch.json`, já removida.
- **Repositório do projeto (08/12):** o Prof. Fábio indicou `https://github.com/fabiofcfontes/agenda-oncologica-inteligente`
  (privado) no lugar do `Oncotimize-API`; o artigo V1.6 já cita esse. Em 08/12, a pedido do autor, foi para lá um
  retrato sem histórico: `front/` com os arquivos rastreados deste repositório (branch `feature/ajustes-figura-ge`,
  `53f317a`, mais este `MEMORIA.md`), `api/` e um `README.md` na raiz (commit `1b72f19`, substituído à noite pelo
  `3cd6cb5`, sem o nome antigo e sem este `MEMORIA.md` e o `CLAUDE.md`). Ficaram de fora `.agents/skills/impeccable/`,
  `.claude/` e `.codex/` (não rastreados). Mudanças futuras do front precisam ir também para lá.
- **Nome antigo tirado do código (08/12, pedido do autor: "tira o que cita oncotimize no codigo"; branch
  `feature/sem-nome-oncotimize`, a partir da `feature/ajustes-figura-ge`; commit `f2c11c8` em 08/12 a pedido do
  autor; PR https://github.com/EuMeChamoCarlos/Oncotimize/pull/12 para o `main`, junto com o
  https://github.com/EuMeChamoCarlos/Oncotimize-API/pull/39 da API):** chaves do `localStorage`
  `agenda.token` e `agenda.tema` (também no script do `index.html`), evento `agenda:sessao-expirada`, `name`
  `agenda-oncologica-front` no `package.json` e no `package-lock.json`, comentários do `tipos.ts`. Quem estava logado
  precisa entrar de novo, e a preferência de tema volta ao padrão. `npm run build` passou. O retrato para o repositório
  do Fábio foi refeito sem o `MEMORIA.md` e o `CLAUDE.md` (notas de trabalho que citam o nome); ver a memória da API.

## 9. Perguntas em aberto

- **Validação pela tela (proposta em 2026-11-17, aguardando o autor):** mudança da API usada por uma tela é validada
  pela tela, na fase dela; casos de borda que a tela não alcança ficam com os testes automáticos da API; Postman só
  quando o autor quiser conferir algo que nenhuma tela mostra. O autor perguntou por que validar no Postman se o front
  existe para essas rotas. Se aprovar, registrar no `CLAUDE.md` daqui e no `AGENTS.md` da API.
- **Retorno do não apto (2026-11-17):** com as aplicações seguintes fixas, só cabem retornos de 1–2 dias (ver memória
  da API, lacuna (b)). Pergunta enviada à enfermagem. **Decisão provisória:** a fase 3 segue sem empurrar os ciclos; a
  tela trata o 422 "nenhum dia possível… registrado como não apto" como resultado válido. Se a LMECC disser que empurra,
  muda só a API.

- **Artigo, feedback do orientador (28/11; ver `..\oncoDoseAPI\MEMORIA.md`, seção 10):** o artigo passa a falar só da
  agenda. O Prof. Fábio pediu uma **figura com a interface da agenda** e um parágrafo explicativo (captura com a API e o
  Postgres ligados, só códigos `PTC…`/`PRE…`). A tela "Plano do dia" sai do texto; confirmar com ele se sai também da
  demonstração na defesa.
- **Moeda na tela (provisório: R$, em `src/util/formatos.ts`, um lugar só):** os custos do seed são fictícios e os números de Gê estão em US$; o protótipo de relatórios usa R$.
- **Imagens dos protótipos:** se o visual deles for a referência, exportar as telas em PNG.
- **Fonte na defesa:** a Atkinson Hyperlegible Next vem do Google Fonts; sem internet, cai para a fonte do sistema.
  Se a apresentação for offline, baixar a fonte para `public/` (sem dependência nova).
- **Skill do professor de Web:** se ela chegar, conferir o código das fases já feitas contra ela.
