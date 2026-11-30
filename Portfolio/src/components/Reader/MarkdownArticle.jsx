import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { resolveMediaUrl } from "../../lib/portfolioApi";
import { createSlugger } from "./headings";

function textOf(node) {
  if (node.type === "text") return node.value;
  return (node.children || []).map(textOf).join("");
}

/** Rehype step: give every heading the same id extractHeadings() produces, once per document. */
function rehypeHeadingIds() {
  return (tree) => {
    const slug = createSlugger();
    const walk = (node) => {
      if (node.type === "element" && /^h[1-6]$/.test(node.tagName)) {
        node.properties = { ...node.properties, id: slug(textOf(node)) };
      }
      (node.children || []).forEach(walk);
    };
    walk(tree);
  };
}

export default function MarkdownArticle({ content, className = "" }) {
  return (
    <div className={`md-article ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHeadingIds]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
              {children}
            </a>
          ),
          img: ({ src, alt }) => <img src={resolveMediaUrl(src)} alt={alt || ""} loading="lazy" />,
        }}
      >
        {content || ""}
      </ReactMarkdown>
    </div>
  );
}
