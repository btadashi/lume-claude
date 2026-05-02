package br.com.lume.content.model;

public record MarkdownDocument(
        String slug,
        String title,
        String description,
        String icon,
        Integer order,
        String content
) {}
