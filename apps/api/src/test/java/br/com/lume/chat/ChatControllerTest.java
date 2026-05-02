package br.com.lume.chat;

import br.com.lume.chat.model.ChatRequest;
import br.com.lume.chat.model.ChatResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Testes de integração HTTP cobrindo ChatController (POST /api/chat).
 * Usa @SpringBootTest + MockMvc. ChatService é substituído por @MockBean.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ChatControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @MockBean
    ChatService chatService;

    // --- POST /api/chat ---

    @Test
    void chat_returns200_withResponse() throws Exception {
        ChatResponse chatResponse = new ChatResponse(
                "Lume is an internal documentation portal.",
                List.of("index", "getting-started/introduction")
        );
        when(chatService.chat(any(ChatRequest.class))).thenReturn(chatResponse);

        String body = objectMapper.writeValueAsString(new ChatRequest("What is Lume?"));

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.answer", is("Lume is an internal documentation portal.")))
                .andExpect(jsonPath("$.sources", hasSize(2)));
    }

    @Test
    void chat_passes_questionToChatService() throws Exception {
        when(chatService.chat(any(ChatRequest.class)))
                .thenReturn(new ChatResponse("Answer.", List.of()));

        String body = objectMapper.writeValueAsString(new ChatRequest("How do I install?"));

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk());

        verify(chatService).chat(argThat(req -> "How do I install?".equals(req.question())));
    }

    @Test
    void chat_returns400_whenRequestBodyIsMissing() throws Exception {
        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
    }

    @Test
    void chat_returns400_whenQuestionIsBlank() throws Exception {
        String body = objectMapper.writeValueAsString(new ChatRequest(""));

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void chat_returnsEmptySources_whenNoContextFound() throws Exception {
        when(chatService.chat(any(ChatRequest.class)))
                .thenReturn(new ChatResponse("I could not find relevant information.", List.of()));

        String body = objectMapper.writeValueAsString(new ChatRequest("Unknown topic?"));

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sources", hasSize(0)));
    }
}
