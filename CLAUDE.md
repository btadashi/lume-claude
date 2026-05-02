# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Lume** is an internal documentation portal with a RAG-powered AI assistant, inspired by Mintlify. It is a lean, read-only documentation system — no database, no authentication, no write endpoints.

## Tool Versions

Managed via `.mise.toml`:
- Java 25 (LTS)
- Maven 3.9.8
- Node 24 / pnpm 9+

## Build & Run Commands

```bash
# Full build (compiles front + back, produces single executable JAR)
mvn package

# Back-end only
cd apps/api && mvn package

# Front-end only (from apps/web)
pnpm install
pnpm build

# Run back-end (dev profile)
cd apps/api && mvn spring-boot:run -Dspring-boot.run.profiles=dev

# Run front-end dev server
cd apps/web && pnpm start

# Back-end tests
cd apps/api && mvn test

# Run a single back-end test class
cd apps/api && mvn test -Dtest=ContentServiceTest

# Front-end tests
cd apps/web && pnpm test
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `LUME_DOCS_PATH` | `./content/docs` | Path to Markdown content |
| `LUME_ASSETS_PATH` | `./content/assets` | Path to assets |
| `OPENAI_API_KEY` | *(required for RAG)* | OpenAI API key for embeddings + chat |

Content reload (without restart): `POST /api/reload`

## Architecture

### Monorepo Structure

```
lume/
├── pom.xml             # Parent POM (modules: apps/api, apps/web)
├── apps/api/           # Spring Boot 3.x back-end
├── apps/web/           # Angular 19+ front-end
└── content/
    ├── docs/           # Markdown files (read-only)
    │   └── _meta.yml   # Single navigation config file
    └── assets/
```

### Back-end (`apps/api/src/main/java/br/com/lume/`)

Two independent subsystems sharing `ContentService`:

- **`content/`** — `ContentController` + `ContentService`: reads `.md` files, parses frontmatter via `commonmark-ext-yaml-front-matter`, handles navigation from `_meta.yml`, and performs substring search.
- **`chat/`** — `ChatController` + `ChatService` + `RagService`: RAG pipeline using LangChain4J. On startup (or `POST /api/reload`), `RagService` splits docs into chunks, generates embeddings (OpenAI), and stores them in `InMemoryEmbeddingStore`. Each chat request retrieves top-K chunks and builds a prompt.

No `application/`, `domain/`, `infrastructure/`, or `repository/` layers — flat package structure by subsystem.

### Front-end (`apps/web/src/app/`)

- **`docs/`** — sidebar, doc page, search dialog, `DocsService` (calls `/api/navigation`, `/api/docs/{slug}`, `/api/search`)
- **`chat/`** — chat panel and messages, `ChatService` (calls `POST /api/chat`)
- **`shared/`** — header component

Angular back-end returns raw Markdown + metadata (never HTML). Front-end renders Markdown client-side with `ngx-markdown`.

### REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/navigation` | Navigation tree (`NavigationNode[]`) |
| `GET` | `/api/docs/{*slug}` | Document by slug |
| `GET` | `/api/search?q=` | Case-insensitive substring search |
| `POST` | `/api/reload` | Reload docs + reindex embeddings |
| `POST` | `/api/chat` | RAG chat (`ChatRequest` → `ChatResponse`) |

### Content Format

Markdown files use YAML frontmatter:
```yaml
---
title: "Page Title"
description: "Brief description"
icon: "book"   # optional
order: 1       # optional
---
```

`_meta.yml` (single file at `content/docs/` root) controls navigation order and labels. Directory structure serves as the base; `_meta.yml` is an optional override.

## Key Design Constraints

- **No database.** `InMemoryEmbeddingStore` is rebuilt on startup.
- **Read-only.** No write endpoints for content. `content/docs/` can be mounted `ro`.
- **No authentication.** Internal use only.
- **Content reload** uses `POST /api/reload` — Spring DevTools restart is for developer convenience only, not the content reload strategy.
- **v1 scope:** Chat is request/response JSON (no streaming SSE), search is substring only, one `_meta.yml` at root, no conversational memory between chat turns.

## Implementation Decisions (Back-end)

### LangChain4J version: `1.0.0-alpha1`

Beta versions (`beta1`–`beta3`) add `chat(ChatMessage...)` and `chat(List<ChatMessage>)` overloads to `ChatLanguageModel`. This creates a compile-time overload ambiguity when Mockito's `argThat(lambda)` is used without an explicit type witness — the compiler cannot infer which overload to target. `1.0.0-alpha1` has only `chat(String)` and `chat(ChatRequest)`, but `chat(String)` is still unambiguous in practice because `ChatRequest` has no `contains()` method... except the Java 25 compiler resolves it differently. The fix is the test-scope shadow below.

### Test-scope shadow of `ChatLanguageModel`

`src/test/java/dev/langchain4j/model/chat/ChatLanguageModel.java` declares a simplified interface with only `String chat(String userMessage)`. This file shadows the library's interface during test compilation, eliminating the overload ambiguity that prevents `argThat(lambda)` from resolving unambiguously. At runtime this shadow takes precedence on the test classpath; all Mockito mocks are created against this simpler contract, which is a strict subset of what the real models implement.

### Java target: `21` (JDK 25)

Spring Boot 3.4.1 ships with ASM 9.6, which cannot parse class files compiled for Java 25 (major version 69). The `@SpringBootTest` context scanner encounters test class files and throws `ClassFormatException`. Compiling with `--release 21` (major version 65) keeps all class files readable by ASM while still running on the Java 25 JDK.

### Mockito: `mock-maker-subclass`

`src/test/resources/mockito-extensions/org.mockito.plugins.MockMaker` contains `mock-maker-subclass`. The default inline mock maker relies on Byte Buddy bytecode instrumentation, which does not yet support Java 25. The subclass maker creates mocks via normal subclassing and has no JVM version restriction; all mocked classes in this project are non-final, so no functionality is lost.

### Stub beans in `LumeConfig`

`langchain4j-spring-boot-starter` `1.0.0-alpha1` ships an empty `LangChain4jAutoConfig` — no OpenAI model beans are auto-configured. `LumeConfig` declares `@ConditionalOnMissingBean` stubs for `EmbeddingModel` (returns zero-vectors) and `ChatLanguageModel` (returns a static string). These allow the Spring context to start in tests without a real API key. When `OPENAI_API_KEY` is set in production and a proper `langchain4j-open-ai-spring-boot-starter` is added, those real beans take precedence.

### `{*slug}` leading slash

Spring MVC's catch-all path variable `{*slug}` captures the suffix **with** a leading `/`. `ContentController` strips it before forwarding to `ContentService.findBySlug()`.

### Blank question validation in `ChatController`

`ChatService.chat()` throws `IllegalArgumentException` for null/blank questions (tested in `ChatServiceTest`). In the controller integration tests `ChatService` is a `@MockBean` that never throws. The controller validates the question itself before delegating, returning `400` immediately — keeping the service unit-testable and the controller integration-testable independently.
