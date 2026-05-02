package dev.langchain4j.model.chat;

/**
 * Test-scope stub of ChatLanguageModel that exposes only chat(String),
 * eliminating overload ambiguity caused by the library's varargs and
 * List overloads when used with Mockito's argThat(lambda).
 */
public interface ChatLanguageModel {
    String chat(String userMessage);
}
