package br.com.lume.chat.model;

import java.util.List;

public record ChatResponse(String answer, List<String> sources) {}
