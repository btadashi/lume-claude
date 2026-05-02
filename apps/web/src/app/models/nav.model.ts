export interface NavigationNode {
  slug: string | null;
  label: string | null;
  group: string | null;
  items: NavigationNode[] | null;
}
