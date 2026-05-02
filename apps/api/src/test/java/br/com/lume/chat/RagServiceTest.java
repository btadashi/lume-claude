package br.com.lume.chat;

import br.com.lume.content.model.MarkdownDocument;
import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.model.output.Response;
import dev.langchain4j.store.embedding.EmbeddingStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RagServiceTest {

    @Mock
    EmbeddingModel embeddingModel;

    @Mock
    EmbeddingStore<TextSegment> embeddingStore;

    RagService ragService;

    @BeforeEach
    void setUp() {
        ragService = new RagService(embeddingModel, embeddingStore, 256, 32, 3);
    }

    // --- index ---

    @Test
    void index_doesNotThrow_forEmptyDocumentList() {
        assertThatNoException().isThrownBy(() -> ragService.index(List.of()));
    }

    @Test
    void index_callsEmbeddingModel_forNonEmptyDocs() {
        stubEmbeddingModel();
        List<MarkdownDocument> docs = List.of(
                doc("index", "Home", "Welcome to Lume documentation portal.")
        );

        ragService.index(docs);

        verify(embeddingModel, atLeastOnce()).embedAll(anyList());
    }

    @Test
    void index_addsEmbeddingsToStore() {
        stubEmbeddingModel();
        List<MarkdownDocument> docs = List.of(
                doc("guide", "Guide", "Step by step guide to configure the system.")
        );

        ragService.index(docs);

        verify(embeddingStore, atLeastOnce()).addAll(anyList(), anyList());
    }

    @Test
    void index_processesMultipleDocuments() {
        stubEmbeddingModel();
        List<MarkdownDocument> docs = List.of(
                doc("index", "Home", "Home page content."),
                doc("guide", "Guide", "Guide content."),
                doc("faq", "FAQ", "Frequently asked questions.")
        );

        ragService.index(docs);

        verify(embeddingModel, atLeastOnce()).embedAll(anyList());
        verify(embeddingStore, atLeastOnce()).addAll(anyList(), anyList());
    }

    @Test
    void index_doesNotCallEmbeddingModel_whenDocListIsEmpty() {
        ragService.index(List.of());

        verify(embeddingModel, never()).embedAll(anyList());
    }

    // --- retrieve ---

    @Test
    void retrieve_returnsNonNullList() {
        stubQueryEmbedding();

        List<String> result = ragService.retrieve("any question", 3);

        assertThat(result).isNotNull();
    }

    @Test
    void retrieve_returnsAtMostMaxResults() {
        stubQueryEmbedding();

        List<String> result = ragService.retrieve("any question", 2);

        assertThat(result).hasSizeLessThanOrEqualTo(2);
    }

    @Test
    void retrieve_callsEmbeddingModel_toEmbedQuery() {
        stubQueryEmbedding();

        ragService.retrieve("how do I configure lume?", 3);

        verify(embeddingModel, atLeastOnce()).embed(any(TextSegment.class));
    }

    @Test
    void retrieve_callsEmbeddingStore_toSearch() {
        stubQueryEmbedding();

        ragService.retrieve("how do I configure lume?", 3);

        verify(embeddingStore, atLeastOnce()).search(any());
    }

    // --- helpers ---

    private MarkdownDocument doc(String slug, String title, String content) {
        return new MarkdownDocument(slug, title, "desc", null, null, content);
    }

    /**
     * Stub para embedAll: retorna um vetor de dimensão fixa para cada segmento recebido.
     */
    private void stubEmbeddingModel() {
        when(embeddingModel.embedAll(anyList())).thenAnswer(inv -> {
            List<TextSegment> segments = inv.getArgument(0);
            List<Embedding> embeddings = segments.stream()
                    .map(s -> Embedding.from(new float[384]))
                    .toList();
            return Response.from(embeddings);
        });
    }

    /**
     * Stub para embed (query): retorna um vetor de dimensão fixa.
     */
    private void stubQueryEmbedding() {
        when(embeddingModel.embed(any(TextSegment.class)))
                .thenReturn(Response.from(Embedding.from(new float[384])));
    }
}
