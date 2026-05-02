export interface MarkdownDocument {
  slug: string;
  title: string;
  description: string | null;
  icon: string | null;
  order: number | null;
  content: string;
}
