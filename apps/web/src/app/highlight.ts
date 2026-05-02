// Tiny TS syntax highlighter — ported from rag.jsx
export function highlightTs(src: string): string {
  let out = src
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  out = out.replace(/(\/\/[^\n]*)/g, '<span class="tk-com">$1</span>');
  out = out.replace(/("[^"]*"|'[^']*'|`[^`]*`)/g, '<span class="tk-str">$1</span>');
  out = out.replace(
    /\b(import|from|const|let|var|async|await|function|return|if|else|new|export|default|true|false|null)\b/g,
    '<span class="tk-key">$1</span>'
  );
  out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tk-num">$1</span>');
  out = out.replace(/(\w+)(?=\()/g, '<span class="tk-fn">$1</span>');
  return out;
}
