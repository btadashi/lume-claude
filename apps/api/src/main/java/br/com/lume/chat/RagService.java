package br.com.lume.chat;

import br.com.lume.content.model.MarkdownDocument;
import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.model.output.Response;
import dev.langchain4j.store.embedding.EmbeddingSearchRequest;
import dev.langchain4j.store.embedding.EmbeddingSearchResult;
import dev.langchain4j.store.embedding.EmbeddingStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class RagService {

    private final EmbeddingModel embeddingModel;
    private final EmbeddingStore<TextSegment> embeddingStore;
    private final int chunkSize;
    private final int chunkOverlap;
    private final int maxResults;

    public RagService(
            EmbeddingModel embeddingModel,
            EmbeddingStore<TextSegment> embeddingStore,
            @Value("${lume.ai.chunk-size}") int chunkSize,
            @Value("${lume.ai.chunk-overlap}") int chunkOverlap,
            @Value("${lume.ai.max-results}") int maxResults) {
        this.embeddingModel = embeddingModel;
        this.embeddingStore = embeddingStore;
        this.chunkSize = chunkSize;
        this.chunkOverlap = chunkOverlap;
        this.maxResults = maxResults;
    }

    public void index(List<MarkdownDocument> docs) {
        if (docs.isEmpty()) return;

        List<TextSegment> segments = new ArrayList<>();
        for (MarkdownDocument doc : docs) {
            String text = "[source:" + doc.slug() + "] " + (doc.content() != null ? doc.content() : "");
            for (String chunk : splitIntoChunks(text, chunkSize, chunkOverlap)) {
                segments.add(TextSegment.from(chunk));
            }
        }

        if (segments.isEmpty()) return;

        Response<List<Embedding>> response = embeddingModel.embedAll(segments);
        embeddingStore.addAll(response.content(), segments);
    }

    public List<String> retrieve(String query, int maxResults) {
        TextSegment querySegment = TextSegment.from(query);
        Response<Embedding> queryEmbedding = embeddingModel.embed(querySegment);

        EmbeddingSearchRequest request = EmbeddingSearchRequest.builder()
                .queryEmbedding(queryEmbedding.content())
                .maxResults(maxResults)
                .build();

        EmbeddingSearchResult<TextSegment> result = embeddingStore.search(request);
        if (result == null || result.matches() == null) return List.of();

        return result.matches().stream()
                .map(match -> match.embedded().text())
                .toList();
    }

    private List<String> splitIntoChunks(String text, int size, int overlap) {
        List<String> chunks = new ArrayList<>();
        int start = 0;
        while (start < text.length()) {
            int end = Math.min(start + size, text.length());
            chunks.add(text.substring(start, end));
            if (end == text.length()) break;
            start = end - overlap;
        }
        return chunks;
    }
}
