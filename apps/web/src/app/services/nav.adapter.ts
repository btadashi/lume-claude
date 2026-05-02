import { NavigationNode } from '../models/nav.model';
import { NavSection, NavItem, NavChild } from '../data';

export function adaptNavigation(nodes: NavigationNode[]): NavSection[] {
  const sections: NavSection[] = [];
  const orphanItems: NavItem[] = [];

  for (const node of nodes) {
    if (node.group) {
      sections.push({
        section: node.group,
        items: (node.items ?? []).map(toNavItem),
      });
    } else if (node.slug) {
      orphanItems.push(leafToItem(node));
    }
  }

  if (orphanItems.length > 0) {
    sections.unshift({ section: 'Documentos', items: orphanItems });
  }
  return sections;
}

function toNavItem(node: NavigationNode): NavItem {
  if (node.group) {
    const children: NavChild[] = (node.items ?? []).flatMap(flattenChildren);
    return {
      id: slugifyGroup(node.group),
      label: node.group,
      icon: 'leaf',
      children,
    };
  }
  return leafToItem(node);
}

function flattenChildren(node: NavigationNode): NavChild[] {
  if (node.slug) {
    return [{ id: node.slug, label: node.label ?? node.slug }];
  }
  return (node.items ?? []).flatMap(flattenChildren);
}

function leafToItem(node: NavigationNode): NavItem {
  return {
    id: node.slug ?? '',
    label: node.label ?? node.slug ?? '',
    icon: 'doc',
  };
}

function slugifyGroup(group: string): string {
  return group
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
