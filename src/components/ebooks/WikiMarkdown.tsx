import { isValidElement, type ReactNode } from "react";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

type Heading = { level: number; title: string; id: string };

function plainMarkdownText(value: string) {
  return value
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .trim();
}

function slugifyHeading(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/[\s-]+/g, "-") || "section";
}

function textFromChildren(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(textFromChildren).join("");
  if (isValidElement<{ children?: ReactNode }>(children)) return textFromChildren(children.props.children);
  return "";
}

function normalizedHeading(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function extractHeadings(markdown: string, title?: string): Heading[] {
  const headings: Heading[] = [];
  const counts = new Map<string, number>();
  const normalizedPageTitle = title ? normalizedHeading(plainMarkdownText(title)) : null;
  let fence: { character: string; length: number } | null = null;
  let titleHeadingSkipped = false;

  for (const line of markdown.split(/\r?\n/)) {
    const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) fence = { character: marker[0], length: marker.length };
      else if (marker[0] === fence.character && marker.length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;

    const match = line.match(/^ {0,3}(#{1,3})[ \t]+(.+?)\s*#*\s*$/);
    if (!match) continue;
    const title = plainMarkdownText(match[2]);
    if (!title) continue;
    if (
      normalizedPageTitle &&
      !titleHeadingSkipped &&
      match[1].length === 1 &&
      normalizedHeading(title) === normalizedPageTitle
    ) {
      titleHeadingSkipped = true;
      continue;
    }
    const baseId = slugifyHeading(title);
    const count = counts.get(baseId) ?? 0;
    counts.set(baseId, count + 1);
    headings.push({ level: match[1].length, title, id: count ? `${baseId}-${count}` : baseId });
  }

  return headings;
}

export function WikiMarkdown({ content, title }: { content: string; title?: string }) {
  const contents = extractHeadings(content, title);
  const renderedCounts = new Map<string, number>();
  const normalizedPageTitle = title ? normalizedHeading(plainMarkdownText(title)) : null;
  let titleHeadingSkipped = false;
  const renderHeading = (tag: "h1" | "h2" | "h3") => {
    const Element = tag;
    return function WikiMarkdownHeading({ children }: { children?: ReactNode }) {
      const headingTitle = plainMarkdownText(textFromChildren(children));
      if (
        tag === "h1" &&
        normalizedPageTitle &&
        !titleHeadingSkipped &&
        normalizedHeading(headingTitle) === normalizedPageTitle
      ) {
        titleHeadingSkipped = true;
        return null;
      }
      const baseId = slugifyHeading(headingTitle);
      const count = renderedCounts.get(baseId) ?? 0;
      renderedCounts.set(baseId, count + 1);
      return <Element id={count ? `${baseId}-${count}` : baseId}>{children}</Element>;
    };
  };
  const components: Components = {
    h1: renderHeading("h1"),
    h2: renderHeading("h2"),
    h3: renderHeading("h3"),
  };

  return (
    <>
      {contents.length >= 3 ? (
        <nav className="wiki-toc" aria-label="On this page">
          <strong>On this page</strong>
          <ol>
            {contents.map((heading, index) => (
              <li className={`wiki-toc-level-${heading.level}`} key={`${heading.id}-${index}`}>
                <a href={`#${heading.id}`}>{heading.title}</a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <div className="wiki-markdown">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSanitize]}
          components={components}
        >
          {content}
        </ReactMarkdown>
      </div>
    </>
  );
}
