import React from "react";

/*
 * A small Markdown renderer for notes. It builds React elements directly
 * (never raw HTML), so a note can't inject markup or scripts into the page.
 * Supports headings, paragraphs, lists, quotes, code blocks, inline code,
 * bold, italic, links and images.
 */

const SAFE_LINK = /^(https?:\/\/|mailto:|#|\/)/i;
const SAFE_IMAGE = /^(https:\/\/|\/)/i;

function renderInline(text, keyBase) {
  const out = [];
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*|_[^_]+_)|(!\[[^\]]*\]\([^)\s]+\))|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const token = m[0];
    const key = `${keyBase}-${i++}`;
    if (m[1]) {
      out.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (m[2]) {
      out.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (m[3]) {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    } else if (m[4]) {
      const [, alt, src] = token.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (SAFE_IMAGE.test(src)) out.push(<img key={key} src={src} alt={alt} loading="lazy" />);
      else out.push(alt);
    } else {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (SAFE_LINK.test(href)) {
        const external = /^https?:/i.test(href);
        out.push(
          <a key={key} href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
            {renderInline(label, key)}
          </a>
        );
      } else {
        out.push(label);
      }
    }
    last = m.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function renderMarkdown(source) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fence = line.match(/^```\s*([\w+-]*)\s*$/);
    if (fence) {
      const code = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i += 1;
      blocks.push(
        <pre key={k++} className="note__code">
          <code data-lang={fence[1] || undefined}>{code.join("\n")}</code>
        </pre>
      );
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      // A note's own title is the h3, so its headings start at h4.
      const level = Math.min(heading[1].length + 2, 6);
      const Tag = `h${level}`;
      blocks.push(<Tag key={k++}>{renderInline(heading[2], `h${k}`)}</Tag>);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(<blockquote key={k++}>{renderInline(quote.join(" "), `q${k}`)}</blockquote>);
      continue;
    }

    const listMatch = line.match(/^\s*([-*]|\d+\.)\s+/);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[1]);
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ""));
        i += 1;
      }
      const Tag = ordered ? "ol" : "ul";
      const listKey = k++;
      blocks.push(
        <Tag key={listKey}>
          {items.map((item, j) => (
            <li key={j}>{renderInline(item, `l${listKey}-${j}`)}</li>
          ))}
        </Tag>
      );
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{1,4}\s|>|\s*([-*]|\d+\.)\s+)/.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    blocks.push(<p key={k++}>{renderInline(para.join(" "), `p${k}`)}</p>);
  }

  return blocks;
}
