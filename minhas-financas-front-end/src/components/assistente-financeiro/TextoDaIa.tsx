import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

interface TextoDaIaProps {
  children: string;
  className?: string;
}

/** Texto em Markdown escrito pela IA. Imagens ficam de fora, para nada ser buscado em outro site. */
export function TextoDaIa({ children, className }: TextoDaIaProps) {
  return (
    <div className={cn("grid min-w-0 grid-cols-1 gap-3 [overflow-wrap:anywhere]", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        disallowedElements={["img"]}
        components={{
          h1: Titulo,
          h2: Titulo,
          h3: Titulo,
          h4: Titulo,
          ul: ({ children }) => <ul className="grid list-disc gap-2 pl-5">{children}</ul>,
          ol: ({ children, start }) => (
            <ol start={start} className="grid list-decimal gap-2 pl-6">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="[&>ul]:mt-2">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          hr: () => <hr className="border-border" />,
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px] [&_td]:border-t [&_td]:py-2 [&_td]:pr-4 [&_th]:py-2 [&_th]:pr-4 [&_th]:font-semibold">
                {children}
              </table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

function Titulo({ children }: { children?: React.ReactNode }) {
  return <h3 className="mt-3 text-[19px] font-semibold leading-[26px] first:mt-0">{children}</h3>;
}
