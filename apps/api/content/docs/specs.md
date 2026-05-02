---
title: "Lume — Arquitetura Enxuta (v1)"
description: "Portal de documentação interna com assistente RAG, inspirado no Mintlify."
order: 1
---

# Lume — Arquitetura Enxuta (v1)

Portal de documentação interna com assistente RAG, inspirado no Mintlify.

---

## 1. Visão Geral

```
┌─────────────────────────────────────────────────────┐
│                  Cliente (Browser)                   │
│              Angular · Tailwind CSS                  │
│        Angular Primitives · ngx-markdown             │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP / REST (JSON)
┌──────────────────────▼──────────────────────────────┐
│              Back-end (Spring Boot)                  │
│                                                      │
│  ┌────────────────────────────────────────────────┐  │
│  │           ContentController                     │  │
│  │  GET /api/navigation                            │  │
│  │  GET /api/docs/{*slug}                          │  │
│  │  GET /api/search?q=                             │  │
│  │  POST /api/reload                               │  │
│  └──────────────────┬─────────────────────────────┘  │
│                     │                                │
│  ┌──────────────────▼─────────────────────────────┐  │
│  │            ContentService                       │  │
│  │  Leitura · Frontmatter · Navegação · Busca      │  │
│  └──────────────────┬─────────────────────────────┘  │
│                     │                                │
│  ┌──────────────────┼─────────────────────────────┐  │
│  │                  │     ChatController            │  │
│  │                  │     POST /api/chat             │  │
│  │                  │              │                 │  │
│  │                  │     ChatService                │  │
│  │                  │         │                      │  │
│  │                  │     RagService                 │  │
│  │                  │     Retrieval · Prompt · LLM   │  │
│  │                  │              │                 │  │
│  │                  ▼              ▼                 │  │
│  │        InMemoryEmbeddingStore (LangChain4J)      │  │
│  └──────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
                       │
                       │ read-only
                       ▼
            ┌─────────────────────┐
            │  content/docs/      │
            │  content/assets/    │
            │  (read-only)        │
            └─────────────────────┘
```

**Princípios de design:**

- **Sem banco de dados.** Conteúdo em Markdown com frontmatter. Embedding store in-memory, reconstruído no startup.
- **Sem autenticação.** Uso interno — sem login, sem roles, sem tokens.
- **Read-only.** O Lume lê os arquivos Markdown — nunca escreve. Sem endpoints de escrita, sem I/O de modificação.
- **Monorepo Maven.** `mvn package` na raiz gera um único JAR executável com front e back.
- **Conteúdo desacoplado.** O diretório de docs é configurável via variável de ambiente, permitindo apontar a aplicação para diferentes bases documentais internas sem alterar código.
- **Subsistemas separados.** Navegação de docs e assistente de IA compartilham o `ContentService`, mas não dependem um do outro.
- **Simplicidade primeiro.** Sem abstrações prematuras. Crescer quando a dor justificar.

---

## 2. Tech Stack

| Camada | Tecnologia | Versão | Papel |
|--------|-----------|--------|-------|
| Runtime | Java | 25 (LTS) | Back-end |
| Framework | Spring Boot | 3.x | REST API, configuração, lifecycle |
| IA / RAG | LangChain4J | 1.x | Embedding, splitting, retrieval, chat |
| LLM Provider | OpenAI ou Anthropic | — | Embeddings + completions |
| Markdown | commonmark-java | 0.24+ | Parsing estrutural (metadados, headings, chunks) |
| YAML | Jackson Dataformat YAML | — | Frontmatter e `_meta.yml` |
| Build | Maven | 3.9+ | Build unificado do monorepo |
| Front-end | Angular | 19+ | SPA |
| UI | Angular Primitives (spartan/ui) | latest | Componentes headless acessíveis |
| Styling | Tailwind CSS | 4.x | Utility-first CSS |
| Markdown (front) | ngx-markdown | latest | Renderização client-side |
| Package manager | pnpm | 9+ | Deps do front-end |

**Testes:**

| Camada | Unitário | Integração |
|--------|----------|------------|
| Back-end | JUnit 5 + Mockito + AssertJ | @SpringBootTest + MockMvc |
| Front-end | Vitest + Angular Testing Library | — (manual na v1) |

---

## 3. Estrutura de Diretórios

```
lume/
├── pom.xml                              # POM pai (modules: apps/api, apps/web)
├── CLAUDE.md                            # Contexto do projeto para pair programming com LLM
├── README.md
│
├── apps/
│   ├── api/                             # Back-end Spring Boot
│   │   ├── pom.xml
│   │   └── src/
│   │       ├── main/
│   │       │   ├── java/br/com/lume/
│   │       │   │   ├── LumeApplication.java
│   │       │   │   │
│   │       │   │   ├── config/
│   │       │   │   │   ├── AiConfig.java
│   │       │   │   │   └── WebConfig.java
│   │       │   │   │
│   │       │   │   ├── content/
│   │       │   │   │   ├── ContentController.java
│   │       │   │   │   ├── ContentService.java
│   │       │   │   │   ├── model/
│   │       │   │   │   │   ├── MarkdownDocument.java
│   │       │   │   │   │   ├── NavigationNode.java
│   │       │   │   │   │   └── SearchResult.java
│   │       │   │   │   └── support/
│   │       │   │   │       └── SlugUtils.java
│   │       │   │   │
│   │       │   │   ├── chat/
│   │       │   │   │   ├── ChatController.java
│   │       │   │   │   ├── ChatService.java
│   │       │   │   │   ├── RagService.java
│   │       │   │   │   ├── model/
│   │       │   │   │   │   ├── ChatRequest.java
│   │       │   │   │   │   └── ChatResponse.java
│   │       │   │   │   └── prompt/
│   │       │   │   │       └── SystemPromptBuilder.java
│   │       │   │   │
│   │       │   │   └── common/
│   │       │   │       └── FileUtils.java
│   │       │   │
│   │       │   └── resources/
│   │       │       ├── application.yml
│   │       │       └── application-dev.yml
│   │       │
│   │       └── test/
│   │           └── java/br/com/lume/
│   │               ├── content/
│   │               │   └── ContentServiceTest.java
│   │               ├── chat/
│   │               │   ├── ChatServiceTest.java
│   │               │   └── RagServiceTest.java
│   │               └── ContentControllerTest.java
│   │
│   └── web/                             # Front-end Angular
│       ├── pom.xml                      # frontend-maven-plugin
│       ├── package.json
│       ├── pnpm-lock.yaml
│       ├── angular.json
│       ├── tsconfig.json
│       ├── tailwind.config.ts
│       └── src/
│           ├── index.html
│           ├── main.ts
│           ├── styles.css
│           │
│           └── app/
│               ├── app.component.ts
│               ├── app.config.ts
│               ├── app.routes.ts
│               │
│               ├── docs/
│               │   ├── docs-shell.component.ts      # Layout: sidebar + content
│               │   ├── sidebar.component.ts
│               │   ├── doc-page.component.ts
│               │   ├── search-dialog.component.ts
│               │   ├── docs.service.ts
│               │   └── docs.model.ts
│               │
│               ├── chat/
│               │   ├── chat-panel.component.ts
│               │   ├── chat-message.component.ts
│               │   ├── chat.service.ts
│               │   └── chat.model.ts
│               │
│               └── shared/
│                   └── header.component.ts
│
├── content/
│   ├── docs/                            # Documentação em Markdown (read-only)
│   │   ├── _meta.yml                    # Navegação global (único arquivo)
│   │   ├── index.md
│   │   ├── getting-started/
│   │   │   ├── introduction.md
│   │   │   └── quickstart.md
│   │   └── guides/
│   │       └── first-guide.md
│   │
│   └── assets/                          # Imagens e recursos referenciados pelos docs
│       └── images/
```

---

## 4. API REST

| Método | Endpoint | Descrição | Response |
|--------|----------|-----------|----------|
| `GET` | `/api/navigation` | Árvore da sidebar | `NavigationNode[]` |
| `GET` | `/api/docs/{*slug}` | Documento por slug | `DocResponse` |
| `GET` | `/api/search?q={query}` | Busca simples por substring | `SearchResult[]` |
| `POST` | `/api/reload` | Recarrega docs e reindexação | `204 No Content` |
| `POST` | `/api/chat` | Pergunta ao assistente RAG | `ChatResponse` (JSON) |

`ContentController` expõe navegação, docs, busca e reload. `ChatController` expõe o chat. Dois controllers, alinhados com os dois subsistemas.

---

## 5. Pipeline RAG

```
 Startup (ou POST /api/reload)
 ──────────────────────────────────────────
  1. ContentService lê todos os .md
  2. RagService recebe os documentos
  3. DocumentSplitter (LangChain4J) → chunks
  4. EmbeddingModel gera vetores (API externa)
  5. InMemoryEmbeddingStore armazena em memória
 ──────────────────────────────────────────

 POST /api/chat
 ──────────────────────────────────────────
  1. ChatService recebe a pergunta
  2. RagService executa retrieval (top-K chunks)
  3. ChatService monta prompt (sistema + contexto)
  4. ChatLanguageModel gera resposta (JSON)
  5. ChatService devolve resposta com fontes
 ──────────────────────────────────────────
```

---

## 6. Navegação e Conteúdo

### Frontmatter

```yaml
---
title: "Título da Página"
description: "Descrição breve"
icon: "book"        # opcional
order: 1            # opcional
---
```

O parsing do frontmatter é feito pelo próprio `ContentService` usando `commonmark-ext-yaml-front-matter` — sem classe separada.

### `_meta.yml` (único, na raiz)

```yaml
navigation:
  - slug: index
    label: "Início"
  - group: "Primeiros Passos"
    items:
      - slug: getting-started/introduction
        label: "Introdução"
      - slug: getting-started/quickstart
        label: "Quickstart"
  - group: "Guias"
    items:
      - slug: guides/first-guide
        label: "Primeiro Guia"
```

Um único `_meta.yml` na raiz de `content/docs/`. A estrutura de diretórios serve como base; o `_meta.yml` funciona como override opcional de ordem e labels.

### Busca

Busca simples por substring (case-insensitive) em título, descrição e conteúdo, implementada como método do `ContentService`. Retorna página e trecho básico.

---

## 7. Configuração

### `application.yml`

```yaml
server:
  port: 8080

lume:
  docs:
    path: ${LUME_DOCS_PATH:./content/docs}
    assets-path: ${LUME_ASSETS_PATH:./content/assets}

  ai:
    chunk-size: 512
    chunk-overlap: 64
    max-results: 5
    system-prompt: |
      Você é o assistente de documentação do Lume.
      Responda exclusivamente com base no contexto fornecido.
      Se a informação não estiver no contexto, diga que não encontrou.
      Responda em português brasileiro.

langchain4j:
  open-ai:
    chat-model:
      api-key: ${OPENAI_API_KEY:}
      model-name: gpt-4o-mini
      temperature: 0.2
    embedding-model:
      api-key: ${OPENAI_API_KEY:}
      model-name: text-embedding-3-small
```

### `application-dev.yml`

```yaml
# Conveniência de desenvolvimento local.
# O restart do devtools NÃO é a estratégia de recarga de conteúdo —
# para isso, use POST /api/reload ou reinicie a aplicação.
spring:
  devtools:
    restart:
      enabled: true

logging:
  level:
    br.com.lume: DEBUG
    dev.langchain4j: DEBUG
```

---

## 8. Decisões Arquiteturais

**ADR-001 — Markdown como source of truth.**
Todo conteúdo vive em arquivos Markdown com frontmatter YAML no diretório `content/docs/`. Sem banco de dados. Sem CMS. Edição via IDE, Git ou qualquer editor de texto.

**ADR-002 — Sem autenticação.**
Uso exclusivamente interno em rede controlada. Sem login, sem roles, sem tokens.

**ADR-003 — Read-only.**
O Lume nunca escreve em `content/docs/` nem em `content/assets/`. Sem endpoints de escrita de documentos. Sem cache em disco. O diretório pode ser montado com permissão `ro`.

**ADR-004 — RAG restrito ao corpus interno.**
O assistente responde exclusivamente com base nos arquivos Markdown. `InMemoryEmbeddingStore` reconstruído no startup. Quando não houver base suficiente, o assistente informa explicitamente. Respostas incluem citação de fontes (páginas/seções).

---

## 9. Decisões de Implementação

Estas não são decisões arquiteturais — são escolhas práticas de implementação que podem mudar sem afetar a arquitetura.

**Parsing estrutural no back-end, renderização no front-end.**
O back-end extrai frontmatter, headings e chunks. A API retorna Markdown cru + metadados — nunca HTML. O front-end renderiza com `ngx-markdown`.

**Monorepo com build unificado.**
`mvn package` compila front e back. Artefato final: um JAR executável.

**Subsistemas separados.**
`content/` (navegação, docs, busca) e `chat/` (RAG, assistente) compartilham o `ContentService` mas não dependem um do outro.

---

## 10. Pontos de vigilância

Itens que não exigem mudança agora, mas devem ser monitorados para não crescerem além do necessário.

**Estrutura do front-end.** A organização em `docs/`, `chat/`, `shared/` está adequada. Componentes como `chat-message.component.ts` e `header.component.ts` são aceitáveis, mas servem de termômetro: se o front continuar se decompondo antes da necessidade real, é sinal de fragmentação prematura. Manter, mas controlar.

**Helpers utilitários.** `SlugUtils.java` e `FileUtils.java` são aceitáveis enquanto forem pequenos e focados. Viram problema se começarem a acumular lógica demais ou se tornarem "gavetas" genéricas. Manter pequenos.

**`SystemPromptBuilder`.** Está dentro de `chat/prompt/`, não como package separado, o que mantém a proposta enxuta. Tudo bem enquanto não evoluir para um sistema de prompts excessivamente formal. Manter simples.

**`spring-devtools`.** O restart via devtools é conveniência local de desenvolvimento — não é a estratégia oficial de recarga de conteúdo. A recarga de conteúdo usa `POST /api/reload` ou restart manual da aplicação. Essa distinção está explícita no `application-dev.yml`.

---

## 11. O que fica fora da v1

| Decisão | Motivo |
|---------|--------|
| WatchService / hot-reload | `POST /api/reload` resolve. WatchService é instável entre OS e em volumes Docker. |
| Streaming SSE (WebFlux) | Chat retorna JSON completo. Streaming entra quando a latência incomodar. |
| Busca full-text elaborada | Substring case-insensitive é suficiente para centenas de docs. |
| Controller separado para busca | Busca é um endpoint do `ContentController`. |
| `_meta.yml` por subdiretório | Um único arquivo na raiz. |
| Testes e2e automatizados | Testes e2e manuais na v1. Playwright entra quando o produto estabilizar. |
| Persistência do índice vetorial | Reconstruído no startup. Persistir quando o tempo de startup incomodar. |
| Front-end fragmentado | Estrutura por subsistema: `docs/`, `chat/`, `shared/`. |
| Camadas profundas no back-end | Sem `application/`, `domain/`, `infrastructure/`, `mapper/`, `repository/`. |
| Packages compartilhados prematuros | Sem design tokens, shared schema ou prompts em packages separados. |
| Múltiplas estratégias de navegação | Estrutura de diretórios + `_meta.yml` único como override. |
| Ranking híbrido / múltiplos retrievers | Um retriever simples. Sofisticar quando houver feedback real. |
| Memória conversacional sofisticada | Cada pergunta é independente na v1. |
| TOC (table of contents lateral) | Entra na Fase 3. A página renderizada já é navegável pelos headings. |

---

## 12. Fases de Implementação

**Fase 0 — Fundação**
Scaffold do monorepo, POMs, Angular, build unificado. `ContentService` com leitura dos .md, frontmatter e navegação. Nenhuma tela.

**Fase 1 — Docs Portal**
`ContentController` (navegação, docs, busca, reload). Shell do front-end com sidebar, página e busca. Produto já usável.

**Fase 2 — AI Assistant**
`AiConfig`, `ChatService`, `RagService`, `ChatController`. Painel de chat no front-end. Pipeline RAG completo com citação de fontes.

**Fase 3 — Refinamentos**
TOC lateral, streaming SSE, breadcrumbs, polish visual Mintlify-like, avaliação de recarga automática de conteúdo, validação de impacto.

---

## 13. Checklist Operacional — TDD do Front-end

### Ferramentas

- Vitest
- Angular Testing Library

### Regra geral

- Testar comportamento do usuário
- Não testar layout, cor, posição ou CSS
- Seguir Red → Green → Refactor
- Implementar navegação primeiro, chat depois

### Fase 1 — Navegação de documentos

**1. docs.service**
- [ ] deve carregar a árvore de navegação da API
- [ ] deve carregar um documento por slug
- [ ] deve executar busca e retornar resultados
- [ ] deve propagar erro ao falhar carregar navegação
- [ ] deve propagar erro ao falhar carregar documento

*Critério para avançar: o front consegue consumir navegação, documento e busca.*

**2. sidebar.component**
- [ ] deve exibir a árvore de navegação recebida
- [ ] deve exibir grupos e seus filhos corretamente
- [ ] deve navegar para /docs/{slug} ao clicar em um item
- [ ] deve marcar como ativo o item correspondente à rota atual
- [ ] deve atualizar o item ativo após navegação
- [ ] não deve navegar ao clicar em item agrupador sem slug
- [ ] deve lidar corretamente com árvore vazia

*Critério para avançar: o usuário consegue navegar pelos docs via sidebar.*

**3. doc-page.component**
- [ ] deve exibir o conteúdo do documento para slug válido
- [ ] deve exibir o título a partir do frontmatter title
- [ ] deve renderizar o Markdown recebido
- [ ] deve renderizar conteúdo rico relevante, como código e imagens referenciadas
- [ ] deve exibir estado de "não encontrado" para slug inexistente
- [ ] clicar em link interno deve navegar dentro da SPA sem reload
- [ ] após navegação por link interno, a sidebar deve refletir o item ativo correto

*Critério para avançar: a aplicação já consegue exibir e navegar entre documentos corretamente.*

**4. docs-shell.component**
- [ ] deve carregar a navegação ao inicializar
- [ ] deve carregar o documento correspondente ao slug da rota
- [ ] deve atualizar o documento quando a rota mudar
- [ ] deve exibir estado de carregamento enquanto busca documento
- [ ] deve exibir estado de erro quando falhar carregar navegação
- [ ] deve exibir estado de erro quando falhar carregar documento

*Critério para avançar: o fluxo principal de abrir o portal e ler docs funciona.*

**5. search-dialog.component**
- [ ] Cmd+K deve abrir o dialog de busca
- [ ] ao abrir, o input deve receber foco
- [ ] digitar um termo deve disparar a busca
- [ ] deve exibir resultados com título e trecho
- [ ] deve atualizar resultados com debounce
- [ ] deve exibir estado vazio quando não houver resultados
- [ ] selecionar um resultado deve fechar o dialog e navegar para o documento
- [ ] Escape deve fechar o dialog
- [ ] reabrir o dialog deve limpar a busca anterior

*Critério para avançar: o usuário consegue encontrar e abrir docs por busca.*

**6. Fluxo integrado de navegação**
- [ ] ao iniciar em uma rota de documento, deve carregar navegação e documento
- [ ] clicar em item da sidebar deve atualizar rota e conteúdo
- [ ] selecionar resultado da busca deve abrir o documento correspondente
- [ ] navegar por link interno no conteúdo deve atualizar documento e item ativo

*Critério para concluir a Fase 1: o usuário consegue abrir, navegar e encontrar documentação sem fricção.*

### Fase 2 — Chat de IA

**7. chat.service**
- [ ] deve enviar a pergunta para a API
- [ ] deve retornar resposta com fontes
- [ ] deve retornar fallback quando a API indicar base insuficiente
- [ ] deve propagar erro quando a API falhar

*Critério para avançar: o front consegue conversar corretamente com a API do chat.*

**8. chat-panel.component — estado inicial**
- [ ] deve renderizar input visível
- [ ] deve renderizar placeholder esperado
- [ ] deve iniciar com botão de envio desabilitado

*Critério para avançar: o estado inicial do chat está correto.*

**9. chat-panel.component — envio**
- [ ] digitar texto válido deve habilitar o botão de envio
- [ ] limpar o input deve desabilitar o botão novamente
- [ ] submeter via botão deve enviar a pergunta
- [ ] submeter via Enter deve enviar a pergunta
- [ ] ao enviar, a mensagem do usuário deve aparecer na conversa
- [ ] após envio, o input deve ser limpo
- [ ] após envio, input e botão devem ficar desabilitados
- [ ] após envio, deve aparecer indicador de carregamento

*Critério para avançar: o fluxo de envio da pergunta funciona corretamente.*

**10. chat-panel.component — resposta**
- [ ] quando a resposta chegar, o loading deve desaparecer
- [ ] a resposta do assistente deve aparecer na conversa
- [ ] o input deve ser reabilitado após a resposta
- [ ] o input deve receber foco novamente após a resposta
- [ ] mensagens do usuário e do assistente devem ser identificáveis de forma distinta

*Critério para avançar: o fluxo input → resposta está funcional.*

**11. chat-panel.component — fontes**
- [ ] quando a resposta incluir fontes, elas devem ser exibidas abaixo da resposta
- [ ] clicar em uma fonte deve navegar para /docs/{slug}

*Critério para avançar: o usuário consegue validar e abrir as fontes da resposta.*

**12. chat-panel.component — base insuficiente**
- [ ] quando a resposta indicar base insuficiente, o aviso deve ser exibido claramente

*Critério para avançar: o fallback do assistente está claro para o usuário.*

**13. chat-panel.component — erro**
- [ ] quando a API falhar, deve exibir mensagem de erro
- [ ] após erro, o input deve ser reabilitado

*Critério para avançar: o chat lida bem com falhas de requisição.*

**14. chat-panel.component — múltiplas perguntas**
- [ ] enviar uma segunda pergunta deve manter os pares pergunta-resposta em ordem
- [ ] a conversa deve acompanhar a última mensagem adicionada

*Critério para avançar: o chat se mantém consistente em uso contínuo.*

**15. chat-message.component**
- [ ] só escrever testes separados se o componente tiver comportamento próprio
- [ ] se tiver, deve exibir texto da resposta
- [ ] se tiver, deve exibir fontes recebidas
- [ ] se tiver, deve exibir fallback corretamente

*Critério para avançar: não duplicar testes que já pertencem ao chat-panel.component.*

**16. Fluxo integrado do chat**
- [ ] enviar pergunta deve exibir loading e depois resposta
- [ ] resposta deve aparecer com fontes quando disponíveis
- [ ] fallback deve aparecer quando não houver base suficiente
- [ ] erro deve aparecer quando a requisição falhar
- [ ] múltiplas interações devem manter a conversa em ordem

*Critério para concluir a Fase 2: o fluxo completo do chat está protegido por testes.*

### Ordem recomendada de execução

1. docs.service
2. sidebar.component
3. doc-page.component
4. docs-shell.component
5. search-dialog.component
6. fluxo integrado de navegação
7. chat.service
8. chat-panel.component — estado inicial
9. chat-panel.component — envio
10. chat-panel.component — resposta
11. chat-panel.component — fontes
12. chat-panel.component — base insuficiente
13. chat-panel.component — erro
14. chat-panel.component — múltiplas perguntas
15. chat-message.component — somente se necessário
16. fluxo integrado do chat

### Regra final de decisão

Antes de adicionar um teste, confirmar:

- [ ] protege um comportamento perceptível pelo usuário?
- [ ] protege um fluxo crítico do produto?
- [ ] evita regressão relevante?

Se a resposta for não, o teste pode esperar.
