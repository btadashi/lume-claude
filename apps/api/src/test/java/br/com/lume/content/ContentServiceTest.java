package br.com.lume.content;

import br.com.lume.content.model.MarkdownDocument;
import br.com.lume.content.model.NavigationNode;
import br.com.lume.content.model.SearchResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class ContentServiceTest {

    @TempDir
    Path docsDir;

    ContentService service;

    @BeforeEach
    void setUp() {
        service = new ContentService(docsDir.toString());
    }

    // --- findBySlug ---

    @Test
    void findBySlug_returnsDocument_whenSlugExists() throws IOException {
        writeDoc("index.md", """
                ---
                title: "Home"
                description: "Welcome"
                ---
                # Home
                Content here.
                """);

        Optional<MarkdownDocument> result = service.findBySlug("index");

        assertThat(result).isPresent();
        assertThat(result.get().slug()).isEqualTo("index");
    }

    @Test
    void findBySlug_returnsEmpty_whenSlugNotFound() {
        Optional<MarkdownDocument> result = service.findBySlug("nonexistent");

        assertThat(result).isEmpty();
    }

    @Test
    void findBySlug_parsesTitle_fromFrontmatter() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "My Guide"
                description: "A guide"
                ---
                Content.
                """);

        MarkdownDocument doc = service.findBySlug("guide").orElseThrow();

        assertThat(doc.title()).isEqualTo("My Guide");
    }

    @Test
    void findBySlug_parsesDescription_fromFrontmatter() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "My Guide"
                description: "A guide description"
                ---
                Content.
                """);

        MarkdownDocument doc = service.findBySlug("guide").orElseThrow();

        assertThat(doc.description()).isEqualTo("A guide description");
    }

    @Test
    void findBySlug_parsesOptionalIcon_fromFrontmatter() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "Guide"
                description: "desc"
                icon: "book"
                ---
                Content.
                """);

        MarkdownDocument doc = service.findBySlug("guide").orElseThrow();

        assertThat(doc.icon()).isEqualTo("book");
    }

    @Test
    void findBySlug_iconIsNull_whenNotInFrontmatter() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "Guide"
                description: "desc"
                ---
                Content.
                """);

        MarkdownDocument doc = service.findBySlug("guide").orElseThrow();

        assertThat(doc.icon()).isNull();
    }

    @Test
    void findBySlug_returnsRawMarkdown_withoutFrontmatter() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "My Guide"
                description: "A guide"
                ---
                # Heading
                Body text.
                """);

        MarkdownDocument doc = service.findBySlug("guide").orElseThrow();

        assertThat(doc.content()).contains("# Heading");
        assertThat(doc.content()).contains("Body text.");
        assertThat(doc.content()).doesNotContain("title:");
        assertThat(doc.content()).doesNotContain("description:");
    }

    @Test
    void findBySlug_supportsNestedSlug() throws IOException {
        Files.createDirectories(docsDir.resolve("getting-started"));
        writeDoc("getting-started/introduction.md", """
                ---
                title: "Introduction"
                description: "Intro"
                ---
                Content.
                """);

        Optional<MarkdownDocument> result = service.findBySlug("getting-started/introduction");

        assertThat(result).isPresent();
        assertThat(result.get().title()).isEqualTo("Introduction");
        assertThat(result.get().slug()).isEqualTo("getting-started/introduction");
    }

    // --- getNavigation ---

    @Test
    void getNavigation_returnsLeafNodes_fromMetaYml() throws IOException {
        writeMetaYml("""
                navigation:
                  - slug: index
                    label: "Home"
                  - slug: guide
                    label: "Guide"
                """);

        List<NavigationNode> nav = service.getNavigation();

        assertThat(nav).hasSize(2);
        assertThat(nav.get(0).label()).isEqualTo("Home");
        assertThat(nav.get(0).slug()).isEqualTo("index");
        assertThat(nav.get(1).label()).isEqualTo("Guide");
    }

    @Test
    void getNavigation_returnsGroupNodes_fromMetaYml() throws IOException {
        writeMetaYml("""
                navigation:
                  - group: "Getting Started"
                    items:
                      - slug: getting-started/introduction
                        label: "Introduction"
                      - slug: getting-started/quickstart
                        label: "Quickstart"
                """);

        List<NavigationNode> nav = service.getNavigation();

        assertThat(nav).hasSize(1);
        NavigationNode group = nav.get(0);
        assertThat(group.group()).isEqualTo("Getting Started");
        assertThat(group.slug()).isNull();
        assertThat(group.items()).hasSize(2);
        assertThat(group.items().get(0).slug()).isEqualTo("getting-started/introduction");
        assertThat(group.items().get(1).slug()).isEqualTo("getting-started/quickstart");
    }

    @Test
    void getNavigation_returnsMixedNodes_leafAndGroup() throws IOException {
        writeMetaYml("""
                navigation:
                  - slug: index
                    label: "Home"
                  - group: "Guides"
                    items:
                      - slug: guides/first-guide
                        label: "First Guide"
                """);

        List<NavigationNode> nav = service.getNavigation();

        assertThat(nav).hasSize(2);
        assertThat(nav.get(0).slug()).isEqualTo("index");
        assertThat(nav.get(1).group()).isEqualTo("Guides");
        assertThat(nav.get(1).items()).hasSize(1);
    }

    @Test
    void getNavigation_returnsEmptyList_whenNoMetaYml() {
        List<NavigationNode> nav = service.getNavigation();

        assertThat(nav).isEmpty();
    }

    // --- search ---

    @Test
    void search_returnsMatch_byTitle() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "My Awesome Guide"
                description: "A guide"
                ---
                Content here.
                """);

        List<SearchResult> results = service.search("awesome");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).slug()).isEqualTo("guide");
        assertThat(results.get(0).title()).isEqualTo("My Awesome Guide");
    }

    @Test
    void search_returnsMatch_byDescription() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "Guide"
                description: "Detailed deployment instructions"
                ---
                Content.
                """);

        List<SearchResult> results = service.search("deployment");

        assertThat(results).hasSize(1);
    }

    @Test
    void search_returnsMatch_byContent() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "Guide"
                description: "desc"
                ---
                This document covers special configuration steps.
                """);

        List<SearchResult> results = service.search("special configuration");

        assertThat(results).hasSize(1);
    }

    @Test
    void search_isCaseInsensitive() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "My Awesome Guide"
                description: "desc"
                ---
                Content.
                """);

        assertThat(service.search("AWESOME")).hasSize(1);
        assertThat(service.search("Awesome")).hasSize(1);
        assertThat(service.search("awesome")).hasSize(1);
    }

    @Test
    void search_returnsEmpty_whenNoMatch() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "Guide"
                description: "desc"
                ---
                Content.
                """);

        List<SearchResult> results = service.search("xyz-nonexistent-term");

        assertThat(results).isEmpty();
    }

    @Test
    void search_returnsExcerpt_forEachResult() throws IOException {
        writeDoc("guide.md", """
                ---
                title: "Guide"
                description: "desc"
                ---
                Some content with the target term in the body.
                """);

        List<SearchResult> results = service.search("target term");

        assertThat(results.get(0).excerpt()).isNotBlank();
    }

    @Test
    void search_canMatchAcrossMultipleDocuments() throws IOException {
        writeDoc("alpha.md", """
                ---
                title: "Alpha"
                description: "desc"
                ---
                Common topic here.
                """);
        writeDoc("beta.md", """
                ---
                title: "Beta"
                description: "desc"
                ---
                Common topic also here.
                """);

        List<SearchResult> results = service.search("common topic");

        assertThat(results).hasSize(2);
    }

    // --- getAllDocuments ---

    @Test
    void getAllDocuments_returnsAllMarkdownFiles() throws IOException {
        writeDoc("index.md", "---\ntitle: Home\ndescription: d\n---\nContent.");
        writeDoc("guide.md", "---\ntitle: Guide\ndescription: d\n---\nContent.");

        List<MarkdownDocument> docs = service.getAllDocuments();

        assertThat(docs).hasSize(2);
    }

    @Test
    void getAllDocuments_excludesMetaYml() throws IOException {
        writeMetaYml("navigation: []");
        writeDoc("index.md", "---\ntitle: Home\ndescription: d\n---\nContent.");

        List<MarkdownDocument> docs = service.getAllDocuments();

        assertThat(docs).hasSize(1);
    }

    @Test
    void getAllDocuments_includesNestedFiles() throws IOException {
        writeDoc("index.md", "---\ntitle: Home\ndescription: d\n---\nContent.");
        Files.createDirectories(docsDir.resolve("guides"));
        writeDoc("guides/first.md", "---\ntitle: First\ndescription: d\n---\nContent.");

        List<MarkdownDocument> docs = service.getAllDocuments();

        assertThat(docs).hasSize(2);
    }

    @Test
    void getAllDocuments_returnsEmptyList_whenNoDocs() {
        List<MarkdownDocument> docs = service.getAllDocuments();

        assertThat(docs).isEmpty();
    }

    // --- reload ---

    @Test
    void reload_reflectsNewDocumentAddedAfterInitialization() throws IOException {
        writeDoc("index.md", "---\ntitle: Home\ndescription: d\n---\nContent.");
        assertThat(service.getAllDocuments()).hasSize(1);

        writeDoc("new-page.md", "---\ntitle: New Page\ndescription: d\n---\nContent.");
        service.reload();

        assertThat(service.getAllDocuments()).hasSize(2);
    }

    @Test
    void reload_reflectsDeletedDocument() throws IOException {
        Path docFile = docsDir.resolve("to-delete.md");
        Files.writeString(docFile, "---\ntitle: Gone\ndescription: d\n---\nContent.");
        service.reload();
        assertThat(service.getAllDocuments()).hasSize(1);

        Files.delete(docFile);
        service.reload();

        assertThat(service.getAllDocuments()).isEmpty();
    }

    // --- helpers ---

    private void writeDoc(String relative, String content) throws IOException {
        Path file = docsDir.resolve(relative);
        Files.createDirectories(file.getParent());
        Files.writeString(file, content);
    }

    private void writeMetaYml(String content) throws IOException {
        Files.writeString(docsDir.resolve("_meta.yml"), content);
    }
}
