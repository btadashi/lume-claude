package br.com.lume.content;

import br.com.lume.chat.ChatService;
import br.com.lume.content.model.MarkdownDocument;
import br.com.lume.content.model.NavigationNode;
import br.com.lume.content.model.SearchResult;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ContentController {

    private final ContentService contentService;
    private final ChatService chatService;

    public ContentController(ContentService contentService, ChatService chatService) {
        this.contentService = contentService;
        this.chatService = chatService;
    }

    @GetMapping("/navigation")
    public List<NavigationNode> getNavigation() {
        return contentService.getNavigation();
    }

    @GetMapping("/docs/{*slug}")
    public ResponseEntity<MarkdownDocument> getDoc(@PathVariable String slug) {
        String cleanSlug = slug.startsWith("/") ? slug.substring(1) : slug;
        return contentService.findBySlug(cleanSlug)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/search")
    public List<SearchResult> search(@RequestParam String q) {
        return contentService.search(q);
    }

    @PostMapping("/reload")
    public ResponseEntity<Void> reload() {
        contentService.reload();
        chatService.reindex();
        return ResponseEntity.noContent().build();
    }
}
