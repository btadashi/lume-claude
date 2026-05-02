package br.com.lume;

import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.model.output.Response;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.inmemory.InMemoryEmbeddingStore;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class LumeConfig {

    @Bean
    public EmbeddingStore<TextSegment> embeddingStore() {
        return new InMemoryEmbeddingStore<>();
    }

    @Bean
    @ConditionalOnMissingBean
    public EmbeddingModel embeddingModel() {
        return segments -> {
            List<Embedding> embeddings = segments.stream()
                    .map(s -> Embedding.from(new float[384]))
                    .toList();
            return Response.from(embeddings);
        };
    }

    @Bean
    @ConditionalOnMissingBean
    public ChatLanguageModel chatLanguageModel() {
        return messages -> Response.from(AiMessage.from("OpenAI API key not configured."));
    }
}
