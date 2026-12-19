import type { ReactNode } from 'react'

const KEYWORDS = new Set(['def', 'for', 'in', 'if', 'not', 'break', 'return', 'while', 'and', 'or', 'else', 'elif', 'True', 'False', 'None'])
const BUILTINS = new Set(['len', 'range', 'print'])

/** Tiny Python tokenizer: enough for the lesson snippets, no dependencies. */
export function highlightPython(line: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\s+)|(#.*$)|(\b\d+\b)|([A-Za-z_][A-Za-z0-9_]*)|(==|!=|<=|>=|[+\-*/<>=:,\[\]\(\)])/g
  let m: RegExpExecArray | null
  let k = 0
  let last = 0
  while ((m = re.exec(line))) {
    if (m.index > last) out.push(line.slice(last, m.index))
    const [tok, ws, comment, num, ident, op] = m
    if (ws) out.push(tok)
    else if (comment) out.push(<span key={k++} className="text-zinc-500 italic">{tok}</span>)
    else if (num) out.push(<span key={k++} className="text-accent-amber">{tok}</span>)
    else if (ident) {
      if (KEYWORDS.has(tok)) out.push(<span key={k++} className="text-accent-violet">{tok}</span>)
      else if (BUILTINS.has(tok)) out.push(<span key={k++} className="text-brand">{tok}</span>)
      else if (line.trimStart().startsWith('def ') && line.includes(`def ${tok}`)) out.push(<span key={k++} className="text-accent-green">{tok}</span>)
      else out.push(<span key={k++} className="text-zinc-200">{tok}</span>)
    } else if (op) out.push(<span key={k++} className="text-zinc-400">{tok}</span>)
    last = m.index + tok.length
  }
  if (last < line.length) out.push(line.slice(last))
  return out
}
