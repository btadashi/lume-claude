package br.com.lume.content;

import br.com.lume.content.model.MarkdownDocument;
import br.com.lume.content.model.NavigationNode;
import br.com.lume.content.model.SearchResult;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import org.commonmark.ext.front.matter.YamlFrontMatterExtension;
import org.commonmark.ext.front.matter.YamlFrontMatterVisitor;
import org.commonmark.node.Node;
import org.commonmark.parser.Parser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.stream.Stream;

@Service
public class ContentService {

    private final String docsPath;
    private final ObjectMapper yaml = new ObjectMapper(new YAMLFactory());

    public ContentService(@Value("${lume.docs.path}") String docsPath) {
        this.docsPath = docsPath;
    }

    public Optional<MarkdownDocument> findBySlug(String slug) {
        Path file = Paths.get(docsPath, slug + ".md");
        if (!Files.exists(file)) return Optional.empty();
        try {
            return Optional.of(parseDocument(file));
        } catch (IOException e) {
            return Optional.empty();
        }
    }

    public List<NavigationNode> getNavigation() {
        Path metaFile = Paths.get(docsPath, "_meta.yml");
        if (!Files.exists(metaFile)) return List.of();
        try {
            Map<String, Object> meta = yaml.readValue(metaFile.toFile(), new TypeReference<>() {});
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> navItems = (List<Map<String, Object>>) meta.get("navigation");
            if (navItems == null) return List.of();
            return navItems.stream().map(this::toNavigationNode).toList();
        } catch (IOException e) {
            return List.of();
        }
    }

    public List<SearchResult> search(String query) {
        String lower = query.toLowerCase();
        return getAllDocuments().stream()
                .filter(doc -> matches(doc, lower))
                .map(doc -> new SearchResult(doc.slug(), doc.title(), buildExcerpt(doc, lower)))
                .toList();
    }

    public List<MarkdownDocument> getAllDocuments() {
        Path root = Paths.get(docsPath);
        if (!Files.exists(root)) return List.of();
        try (Stream<Path> walk = Files.walk(root)) {
            return walk
                    .filter(Files::isRegularFile)
                    .filter(p -> p.getFileName().toString().endsWith(".md"))
                    .filter(p -> !p.getFileName().toString().equals("_meta.yml"))
                    .map(p -> {
                        try { return parseDocument(p); } catch (IOException e) { return null; }
                    })
                    .filter(Objects::nonNull)
                    .toList();
        } catch (IOException e) {
            return List.of();
        }
    }

    public void reload() {
        // reads from disk on every call — no-op
    }

    private MarkdownDocument parseDocument(Path file) throws IOException {
        String raw = Files.readString(file);
        Parser parser = Parser.builder()
                .extensions(List.of(YamlFrontMatterExtension.create()))
                .build();
        Node doc = parser.parse(raw);
        YamlFrontMatterVisitor visitor = new YamlFrontMatterVisitor();
        doc.accept(visitor);
        Map<String, List<String>> fm = visitor.getData();

        String title = getValue(fm, "title");
        String description = getValue(fm, "description");
        String icon = getValue(fm, "icon");
        String orderStr = getValue(fm, "order");
        Integer order = orderStr != null ? Integer.parseInt(orderStr) : null;
        String slug = computeSlug(file);
        String content = stripFrontmatter(raw);

        return new MarkdownDocument(slug, title, description, icon, order, content);
    }

    private String getValue(Map<String, List<String>> fm, String key) {
        List<String> values = fm.get(key);
        return (values != null && !values.isEmpty()) ? values.get(0) : null;
    }

    private String computeSlug(Path file) {
        String rel = Paths.get(docsPath).relativize(file).toString()
                .replace("\\", "/")
                .replaceAll("\\.md$", "");
        return rel;
    }

    private String stripFrontmatter(String raw) {
        if (!raw.startsWith("---")) return raw;
        int firstEnd = raw.indexOf('\n');
        if (firstEnd == -1) return raw;
        int secondDashes = raw.indexOf("\n---", firstEnd);
        if (secondDashes == -1) return raw;
        int afterDashes = raw.indexOf('\n', secondDashes + 1);
        if (afterDashes == -1) return "";
        return raw.substring(afterDashes + 1);
    }

    @SuppressWarnings("unchecked")
    private NavigationNode toNavigationNode(Map<String, Object> raw) {
        if (raw.containsKey("group")) {
            List<Map<String, Object>> items = (List<Map<String, Object>>) raw.get("items");
            List<NavigationNode> children = items == null ? List.of() :
                    items.stream().map(this::toNavigationNode).toList();
            return new NavigationNode(null, null, (String) raw.get("group"), children);
        }
        return new NavigationNode((String) raw.get("slug"), (String) raw.get("label"), null, null);
    }

    private boolean matches(MarkdownDocument doc, String lower) {
        return (doc.title() != null && doc.title().toLowerCase().contains(lower))
                || (doc.description() != null && doc.description().toLowerCase().contains(lower))
                || (doc.content() != null && doc.content().toLowerCase().contains(lower));
    }

    private String buildExcerpt(MarkdownDocument doc, String query) {
        String text = doc.content() != null ? doc.content() : "";
        int idx = text.toLowerCase().indexOf(query);
        if (idx == -1) {
            return doc.description() != null ? doc.description() : doc.title();
        }
        int start = Math.max(0, idx - 50);
        int end = Math.min(text.length(), idx + query.length() + 100);
        return "..." + text.substring(start, end) + "...";
    }
}
