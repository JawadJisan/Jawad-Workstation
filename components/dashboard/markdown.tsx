import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Text from the database, which is never trusted: HTML in it is shown as text,
 * and links with "javascript:" lose their address.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 text-body-md break-words [&_a]:text-signal [&_a]:underline [&_blockquote]:border-l [&_blockquote]:border-line [&_blockquote]:pl-4 [&_code]:font-mono [&_h2]:font-display [&_h2]:text-headline-md [&_h3]:font-display [&_h3]:text-title-lg [&_h4]:font-display [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-sm [&_pre]:border [&_pre]:border-line [&_pre]:p-4 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-line [&_td]:px-2 [&_th]:border [&_th]:border-line [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-6">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // The page already has its own h1.
          h1: ({ children }) => <h2>{children}</h2>,
          h2: ({ children }) => <h3>{children}</h3>,
          h3: ({ children }) => <h4>{children}</h4>,
          // Code that scrolls sideways has to be reachable with the keyboard.
          pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
          // The content policy blocks images from other sites.
          img: ({ src, alt }) => (
            <a href={typeof src === "string" ? src : undefined}>
              {alt || "image"}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
