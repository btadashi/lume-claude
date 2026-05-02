package br.com.lume;

import br.com.lume.chat.ChatService;
import br.com.lume.content.ContentService;
import br.com.lume.content.model.MarkdownDocument;
import br.com.lume.content.model.NavigationNode;
import br.com.lume.content.model.SearchResult;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Testes de integração HTTP cobrindo ContentController e ChatController.
 * Usa @SpringBootTest + MockMvc conforme especificado no SPECS.md.
 * Dependências externas (ContentService, ChatService) são substituídas por @MockBean.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ContentControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @MockBean
    ContentService contentService;

    @MockBean
    ChatService chatService;

    // --- GET /api/navigation ---

    @Test
    void getNavigation_returns200_withNavigationTree() throws Exception {
        List<NavigationNode> nav = List.of(
                new NavigationNode("index", "Home", null, null),
                new NavigationNode(null, null, "Guides", List.of(
                        new NavigationNode("guides/first", "First Guide", null, null)
                ))
        );
        when(contentService.getNavigation()).thenReturn(nav);

        mockMvc.perform(get("/api/navigation"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].slug", is("index")))
                .andExpect(jsonPath("$[0].label", is("Home")))
                .andExpect(jsonPath("$[1].group", is("Guides")))
                .andExpect(jsonPath("$[1].items", hasSize(1)))
                .andExpect(jsonPath("$[1].items[0].slug", is("guides/first")));
    }

    @Test
    void getNavigation_returns200_withEmptyList_whenNoMetaYml() throws Exception {
        when(contentService.getNavigation()).thenReturn(List.of());

        mockMvc.perform(get("/api/navigation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    // --- GET /api/docs/{*slug} ---

    @Test
    void getDoc_returns200_withDocument_whenSlugExists() throws Exception {
        MarkdownDocument doc = new MarkdownDocument(
                "getting-started/introduction",
                "Introduction",
                "Getting started with Lume",
                "book",
                1,
                "# Introduction\nWelcome to Lume."
        );
        when(contentService.findBySlug("getting-started/introduction")).thenReturn(Optional.of(doc));

        mockMvc.perform(get("/api/docs/getting-started/introduction"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.slug", is("getting-started/introduction")))
                .andExpect(jsonPath("$.title", is("Introduction")))
                .andExpect(jsonPath("$.description", is("Getting started with Lume")))
                .andExpect(jsonPath("$.content", containsString("# Introduction")));
    }

    @Test
    void getDoc_returns404_whenSlugNotFound() throws Exception {
        when(contentService.findBySlug("nonexistent/page")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/docs/nonexistent/page"))
                .andExpect(status().isNotFound());
    }

    @Test
    void getDoc_returns200_forRootSlug() throws Exception {
        MarkdownDocument doc = new MarkdownDocument(
                "index", "Home", "Welcome", null, null, "# Home\nWelcome."
        );
        when(contentService.findBySlug("index")).thenReturn(Optional.of(doc));

        mockMvc.perform(get("/api/docs/index"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug", is("index")));
    }

    @Test
    void getDoc_returnsRawMarkdown_notHtml() throws Exception {
        MarkdownDocument doc = new MarkdownDocument(
                "guide", "Guide", "desc", null, null, "# Heading\nBody."
        );
        when(contentService.findBySlug("guide")).thenReturn(Optional.of(doc));

        mockMvc.perform(get("/api/docs/guide"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", containsString("# Heading")))
                .andExpect(jsonPath("$.content", not(containsString("<h1>"))));
    }

    // --- GET /api/search?q= ---

    @Test
    void search_returns200_withResults() throws Exception {
        List<SearchResult> results = List.of(
                new SearchResult("guide", "My Guide", "...guide content...")
        );
        when(contentService.search("guide")).thenReturn(results);

        mockMvc.perform(get("/api/search").param("q", "guide"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].slug", is("guide")))
                .andExpect(jsonPath("$[0].title", is("My Guide")))
                .andExpect(jsonPath("$[0].excerpt", is("...guide content...")));
    }

    @Test
    void search_returns200_withEmptyList_whenNoMatch() throws Exception {
        when(contentService.search(anyString())).thenReturn(List.of());

        mockMvc.perform(get("/api/search").param("q", "xyz-nonexistent"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void search_delegatesQueryToContentService() throws Exception {
        when(contentService.search("deployment")).thenReturn(List.of());

        mockMvc.perform(get("/api/search").param("q", "deployment"))
                .andExpect(status().isOk());

        verify(contentService).search("deployment");
    }

    // --- POST /api/reload ---

    @Test
    void reload_returns204_andDelegatesToContentService() throws Exception {
        doNothing().when(contentService).reload();
        doNothing().when(chatService).reindex();

        mockMvc.perform(post("/api/reload"))
                .andExpect(status().isNoContent());

        verify(contentService).reload();
    }

    @Test
    void reload_triggersReindexOfChatService() throws Exception {
        doNothing().when(contentService).reload();
        doNothing().when(chatService).reindex();

        mockMvc.perform(post("/api/reload"))
                .andExpect(status().isNoContent());

        verify(chatService).reindex();
    }

}
