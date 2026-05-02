package br.com.lume.content.model;

import java.util.List;

public record NavigationNode(
        String slug,
        String label,
        String group,
        List<NavigationNode> items
) {}
