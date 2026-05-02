package br.com.lume.chat;

import br.com.lume.chat.model.ChatRequest;
import br.com.lume.chat.model.ChatResponse;
import br.com.lume.content.ContentService;
import br.com.lume.content.model.MarkdownDocument;
import dev.langchain4j.model.chat.ChatLanguageModel;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock
    RagService ragService;

    @Mock
    ChatLanguageModel chatLanguageModel;

    @Mock
    ContentService contentService;

    ChatService chatService;

    @BeforeEach
    void setUp() {
        chatService = new ChatService(ragService, chatLanguageModel, contentService);
    }

    // --- chat ---

    @Test
    void chat_returnsResponse_withAnswer() {
        when(ragService.retrieve(anyString(), anyInt())).thenReturn(List.of("Lume is a documentation portal."));
        when(chatLanguageModel.chat(anyString())).thenReturn("Lume is an internal documentation tool.");

        ChatResponse response = chatService.chat(new ChatRequest("What is Lume?"));

        assertThat(response.answer()).isNotBlank();
        assertThat(response.answer()).isEqualTo("Lume is an internal documentation tool.");
    }

    @Test
    void chat_usesRagContextFromRetriever() {
        when(ragService.retrieve(eq("What is Lume?"), anyInt()))
                .thenReturn(List.of("Lume is a documentation portal."));
        when(chatLanguageModel.chat(anyString())).thenReturn("An answer.");

        chatService.chat(new ChatRequest("What is Lume?"));

        verify(ragService).retrieve(eq("What is Lume?"), anyInt());
    }

    @Test
    void chat_callsChatLanguageModel_withPromptContainingContext() {
        when(ragService.retrieve(anyString(), anyInt()))
                .thenReturn(List.of("Context chunk about configuration."));
        when(chatLanguageModel.chat(anyString())).thenReturn("Answer.");

        chatService.chat(new ChatRequest("How to configure?"));

        verify(chatLanguageModel).chat(argThat(prompt ->
                prompt.contains("Context chunk about configuration.")
        ));
    }

    @Test
    void chat_callsChatLanguageModel_withPromptContainingQuestion() {
        when(ragService.retrieve(anyString(), anyInt())).thenReturn(List.of("Some context."));
        when(chatLanguageModel.chat(anyString())).thenReturn("Answer.");

        chatService.chat(new ChatRequest("How to configure?"));

        verify(chatLanguageModel).chat(argThat(prompt ->
                prompt.contains("How to configure?")
        ));
    }

    @Test
    void chat_returnsSources_fromRetrievedChunks() {
        when(ragService.retrieve(anyString(), anyInt()))
                .thenReturn(List.of("[source:getting-started/introduction] Introduction content."));
        when(chatLanguageModel.chat(anyString())).thenReturn("Answer.");

        ChatResponse response = chatService.chat(new ChatRequest("Where do I start?"));

        assertThat(response.sources()).isNotNull();
    }

    @Test
    void chat_returnsEmptySources_whenRetrieverReturnsNothing() {
        when(ragService.retrieve(anyString(), anyInt())).thenReturn(List.of());
        when(chatLanguageModel.chat(anyString())).thenReturn("I could not find relevant information.");

        ChatResponse response = chatService.chat(new ChatRequest("Unknown topic?"));

        assertThat(response.sources()).isEmpty();
    }

    @Test
    void chat_throwsException_whenQuestionIsNull() {
        assertThatThrownBy(() -> chatService.chat(new ChatRequest(null)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void chat_throwsException_whenQuestionIsBlank() {
        assertThatThrownBy(() -> chatService.chat(new ChatRequest("   ")))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // --- reindex ---

    @Test
    void reindex_delegatesToRagService_withAllDocuments() {
        List<MarkdownDocument> docs = List.of(
                new MarkdownDocument("index", "Home", "desc", null, null, "Content.")
        );
        when(contentService.getAllDocuments()).thenReturn(docs);

        chatService.reindex();

        verify(ragService).index(docs);
    }

    @Test
    void reindex_callsGetAllDocuments() {
        when(contentService.getAllDocuments()).thenReturn(List.of());

        chatService.reindex();

        verify(contentService).getAllDocuments();
    }
}
