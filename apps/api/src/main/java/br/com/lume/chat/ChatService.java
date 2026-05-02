package br.com.lume.chat;

import br.com.lume.chat.model.ChatRequest;
import br.com.lume.chat.model.ChatResponse;
import br.com.lume.content.ContentService;
import br.com.lume.content.model.MarkdownDocument;
import dev.langchain4j.model.chat.ChatLanguageModel;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

@Service
public class ChatService {

    private final RagService ragService;
    private final ChatLanguageModel chatLanguageModel;
    private final ContentService contentService;

    public ChatService(RagService ragService, ChatLanguageModel chatLanguageModel, ContentService contentService) {
        this.ragService = ragService;
        this.chatLanguageModel = chatLanguageModel;
        this.contentService = contentService;
    }

    public ChatResponse chat(ChatRequest request) {
        if (request.question() == null || request.question().isBlank()) {
            throw new IllegalArgumentException("Question cannot be blank");
        }

        List<String> chunks = ragService.retrieve(request.question(), 5);
        String context = String.join("\n\n", chunks);
        String prompt = "Context:\n" + context + "\n\nQuestion: " + request.question();

        String answer = chatLanguageModel.chat(prompt);
        List<String> sources = extractSources(chunks);

        return new ChatResponse(answer, sources);
    }

    public void reindex() {
        List<MarkdownDocument> docs = contentService.getAllDocuments();
        ragService.index(docs);
    }

    private List<String> extractSources(List<String> chunks) {
        return chunks.stream()
                .filter(c -> c.startsWith("[source:"))
                .map(c -> {
                    int end = c.indexOf(']');
                    return end > 8 ? c.substring(8, end) : null;
                })
                .filter(Objects::nonNull)
                .distinct()
                .toList();
    }
}
