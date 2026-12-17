import type { Color, ElementTable, EngineInterface, Register } from 'claude-code'

// What each part of a reply is drawn in. Text colours only: the terminal's background shows through.
type Palette = {
  heading: Color
  subheading: Color
  bold: Color
  code: Color
  marker: Color
  question: Color
  alert: Color
  ok: Color
  bad: Color
  number: Color
  arrow: Color
}

// Follows the person's /theme: light, dark and colour-blind themes all stay readable.
const palette: Palette = {
  heading: 'claude',
  subheading: 'merged',
  bold: 'merged',
  code: 'permission',
  marker: 'suggestion',
  question: 'warning',
  alert: 'error',
  ok: 'success',
  bad: 'error',
  number: 'planMode',
  arrow: 'suggestion',
}

type Segment =
  | { kind: 'markdown'; text: string }
  | { kind: 'heading'; level: number; text: string; isDim?: boolean }
  | { kind: 'lead'; text: string; isDim?: boolean }
  | { kind: 'questions'; title: string; items: string[] }
  | { kind: 'warning'; text: string }
  | { kind: 'paragraph'; text: string; isDim?: boolean; isAsk?: boolean }
  | { kind: 'list'; items: ListItem[]; isDim?: boolean }

type ListItem = { depth: number; marker: string; isOrdered: boolean; text: string }

const HEADING = /^(#{1,6})\s+(.*)$/
const LEAD = /^\*\*([^*]+)\*\*:?$/
const NUMBERED = /^\d+\.\s+/
// Tested against the line with its bold and code marks stripped, so `**Questions:**` and `**Questions**:` both match.
const QUESTIONS_TITLE = /^Questions?:?$/i
const CONTINUATION = /^\s+\S/
// A paragraph opening `**Warning:**` or `**Warning**:`, drawn in a box of its own.
const WARNING = /^\*\*Warning:?\*\*:?\s*/i
const FENCE = /^\s*(```|~~~)/

const LIST_ITEM = /^(\s*)([-*+]|\d+\.)\s+(.*)$/
// Blocks the engine's renderer should keep: tables, links, quotes, rules, html, fences.
const RICH = /^\s*(\||>|<|---|\*\*\*|```|~~~)|\[[^\]]*\]\(|https?:\/\//m

const plain = (text: string) => text.replace(/\*\*|__|`/g, '').trim()

// Ends with `?`, optionally followed by bracketed notes such as a recommendation, which may hold brackets of their own.
const asks = (text: string) => {
  let rest = text.trimEnd()
  while (rest.endsWith(')')) {
    // Peel one whole bracket group off the end, nested brackets included.
    let depth = 0
    let at = rest.length - 1
    for (; at >= 0; at--) {
      if (rest[at] === ')') depth++
      else if (rest[at] === '(' && --depth === 0) break
    }
    if (at < 0) return false
    rest = rest.slice(0, at).trimEnd()
  }
  return rest.endsWith('?')
}

// A markdown block we can draw ourselves: a paragraph or a flat or nested list.
const classify = (block: string): Segment => {
  // Before RICH, so a warning that holds a link or a list keeps its box; its body is drawn by the engine.
  if (WARNING.test(block)) return { kind: 'warning', text: block.replace(WARNING, '').trim() }
  if (RICH.test(block)) return { kind: 'markdown', text: block }

  const lines = block.split('\n')
  if (!LIST_ITEM.test(lines[0] ?? '')) return { kind: 'paragraph', text: block }

  const items: ListItem[] = []
  for (const line of lines) {
    const item = LIST_ITEM.exec(line)
    const last = items[items.length - 1]
    if (item) {
      const marker = item[2] ?? '-'
      items.push({
        depth: Math.floor((item[1] ?? '').length / 2),
        marker,
        isOrdered: /\d/.test(marker),
        text: (item[3] ?? '').trim(),
      })
    } else if (last) {
      last.text += ` ${line.trim()}`
    }
  }
  return { kind: 'list', items }
}

// Splits the plain markdown between coloured bits into blocks at blank lines, fences kept whole.
const blocks = (lines: string[]): Segment[] => {
  const out: Segment[] = []
  let block: string[] = []
  let isInFence = false
  const end = () => {
    const text = block.join('\n').trim()
    if (text !== '') out.push(classify(text))
    block = []
  }
  for (const line of lines) {
    if (FENCE.test(line)) isInFence = !isInFence
    // A list may start straight under a paragraph line, as in "Checks:" then "- lint clean".
    const isListStart = !isInFence && LIST_ITEM.test(line) && block.length > 0 && !LIST_ITEM.test(block[0] ?? '')
    // A warning keeps the list under it, so the list stays in its box.
    if (isListStart && !RICH.test(block.join('\n')) && !WARNING.test(block[0] ?? '')) end()
    if (!isInFence && line.trim() === '') end()
    else block.push(line)
  }
  end()
  return out
}

// Words in plain text worth a colour. At one spot the first alternative wins, so a path keeps its digits.
const LINE_NUMBER = String.raw`(?::\d+(?::\d+)?)?`
const EXTENSIONS = 'tsx?|jsx?|mjs|cjs|json|md|py|rb|go|rs|java|kt|swift|cpp|css|scss|html|ya?ml|toml|sh|zsh|lock|txt|sql'
const WORD = new RegExp(
  [
    // Status words in either case; the flag can't be "i", which would blur camelCase.
    String.raw`(?<ok>\b(?:[Pp]ass(?:es|ed)?|[Ff]ixed|[Cc]lean|PASS(?:ED)?)\b|✔)`,
    String.raw`(?<bad>\b(?:[Ff]ail(?:s|ed|ing)?|[Ee]rrors?|[Bb]roken|FAIL(?:ED)?|ERRORS?)\b|✘)`,
    // ~/x, ./x, ../x, /a/b, a/b.ext and file.ext; never a bare a/b like "light/dark".
    String.raw`(?<path>(?<![\w./~-])(?:(?:~|\.{1,2})\/(?:[\w.@-]+\/)*[\w@-]+(?:\.[\w-]+)*` +
      String.raw`|\/[\w.@-]+(?:\/[\w.@-]+)*\/[\w@-]+(?:\.[\w-]+)*` +
      String.raw`|(?:[\w.@-]+\/)+[\w@-]+\.\w+` +
      String.raw`|\b[\w-]+\.(?:${EXTENSIONS})\b)${LINE_NUMBER})`,
    // camelCase, snake_case and name().
    String.raw`(?<ident>\b[a-z][a-z0-9]*(?:[A-Z][a-z0-9]+)+\b|\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b|\b[A-Za-z_]\w*\(\))`,
    String.raw`(?<number>\b\d+(?:[.,:]\d+)*(?:%|ms|KB|MB|GB|[smhdwkx]\b|\b))`,
    String.raw`(?<arrow>→|⇒|←|->)`,
  ].join('|'),
  'g',
)

type Run = { text: string; color?: Color; weight?: 'bold'; italic?: boolean; isDim?: boolean }

// Inline markdown to coloured runs: `code`, **bold**, *italic*, (asides), and the words WORD names.
export const runs = (text: string, palette: Palette): Run[] => {
  const out: Run[] = []
  const words = (chunk: string) => {
    let at = 0
    for (const m of chunk.matchAll(WORD)) {
      const index = m.index ?? 0
      const g = m.groups ?? {}
      if (index > at) out.push({ text: chunk.slice(at, index) })
      const color = g.ok ? palette.ok : g.bad ? palette.bad : g.number ? palette.number : g.arrow ? palette.arrow : palette.code
      out.push({ text: m[0], color })
      at = index + m[0].length
    }
    if (at < chunk.length) out.push({ text: chunk.slice(at) })
  }
  const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])|(?<!\w)\(([^()\n]+)\)/g
  let at = 0
  for (const m of text.matchAll(INLINE)) {
    const index = m.index ?? 0
    if (index > at) words(text.slice(at, index))
    if (m[1] !== undefined) out.push({ text: m[1], color: palette.code })
    else if (m[2] !== undefined || m[3] !== undefined) {
      // Odd pieces sat between backticks: code, kept bold.
      ;(m[2] ?? m[3] ?? '').split(/`([^`]+)`/).forEach((piece, n) => {
        if (piece !== '') out.push({ text: piece, color: n % 2 ? palette.code : palette.bold, weight: 'bold' })
      })
    }
    else if (m[4] !== undefined) out.push({ text: m[4], italic: true })
    else out.push(...[{ text: '(' }, ...runs(m[5] ?? '', palette), { text: ')' }].map(r => ({ ...r, isDim: true })))
    at = index + m[0].length
  }
  if (at < text.length) words(text.slice(at))
  return out
}

// Splits a reply into the bits we colour and the markdown we leave to the engine.
export const segment = (text: string): Segment[] => {
  const lines = text.split('\n')
  const segments: Segment[] = []
  let buffer: string[] = []
  let isInFence = false

  const flush = () => {
    segments.push(...blocks(buffer))
    buffer = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''

    if (FENCE.test(line)) isInFence = !isInFence
    if (isInFence || FENCE.test(line)) {
      buffer.push(line)
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      flush()
      segments.push({ kind: 'heading', level: (heading[1] ?? '').length, text: plain(heading[2] ?? '') })
      continue
    }

    // A numbered list under a "Questions:" line, or with no title, a numbered list whose every item is a question.
    // Blank lines between the title and its list are skipped; an indented line continues the item above.
    const hasTitle = QUESTIONS_TITLE.test(plain(line))
    let start = hasTitle ? i + 1 : i
    while (hasTitle && start < lines.length && (lines[start] ?? '').trim() === '') start++
    if (hasTitle || NUMBERED.test(line)) {
      const items: string[] = []
      let j = start
      for (; j < lines.length; j++) {
        const next = lines[j] ?? ''
        if (NUMBERED.test(next)) items.push(next.replace(NUMBERED, '').trim())
        else if (items.length > 0 && CONTINUATION.test(next)) items[items.length - 1] += `\n${next.trim()}`
        else break
      }
      const isQuestion = (item: string) => asks(item.split('\n')[0] ?? '')
      if (items.length > 0 && (hasTitle || items.every(isQuestion))) {
        flush()
        segments.push({ kind: 'questions', title: hasTitle ? plain(line).replace(/:$/, '') : 'Questions', items })
        i = j - 1
        continue
      }
      if (!hasTitle && items.length > 0) {
        // Not a question list: keep the whole list as markdown so a later item isn't re-read alone.
        buffer.push(...lines.slice(i, j))
        i = j - 1
        continue
      }
    }

    // A bold "Warning:" line on its own is a warning, not a lead: leave it with the lines below.
    const lead = WARNING.test(line.trim()) ? null : LEAD.exec(line.trim())
    if (lead) {
      flush()
      segments.push({ kind: 'lead', text: plain(lead[1] ?? '') })
      continue
    }

    buffer.push(line)
  }

  flush()
  quietChecks(segments)
  const last = segments[segments.length - 1]
  if (last?.kind === 'paragraph' && asks(last.text)) last.isAsk = true
  return segments
}

const CHECKS_TITLE = /^(checks?|verified|verification)\b/i
// A failure, but not "0 failed" or "no errors".
const FAILURE = /(?<!\b(?:0|no|zero)\s+)\b(?:fail(?:s|ed|ing|ures?)?|errors?|broken)\b|✘/i

const textOf = (s: Segment) =>
  s.kind === 'list' ? s.items.map(item => item.text).join('\n') : s.kind === 'questions' ? '' : s.text

// Dims a "Checks" line and the lists straight after it, unless any of it reports a failure.
const quietChecks = (segments: Segment[]) => {
  segments.forEach((title, i) => {
    if (!(title.kind === 'heading' || title.kind === 'lead' || title.kind === 'paragraph')) return
    if (!CHECKS_TITLE.test(plain(title.text))) return
    const section: Segment[] = [title]
    for (const next of segments.slice(i + 1)) {
      if (next.kind !== 'list') break
      section.push(next)
    }
    if (section.some(s => FAILURE.test(textOf(s)))) return
    for (const s of section) if (s.kind !== 'markdown' && s.kind !== 'questions' && s.kind !== 'warning') s.isDim = true
  })
}

type ToolCall = { tool: string; input: unknown; isRunning: boolean; isErrored: boolean; isInterrupted: boolean; output?: unknown }

const VERBS: Record<string, string> = {
  Bash: 'Ran', Read: 'Read', Write: 'Wrote', Edit: 'Edited', NotebookEdit: 'Edited', Grep: 'Searched',
  Glob: 'Listed', WebFetch: 'Fetched', WebSearch: 'Searched the web for', Agent: 'Delegated', Skill: 'Loaded',
}

const TARGET_KEYS = ['command', 'file_path', 'notebook_path', 'path', 'pattern', 'url', 'query', 'skill', 'description']

const field = (input: unknown, keys: string[]) => {
  if (input === null || typeof input !== 'object') return undefined
  for (const key of keys) {
    const value: unknown = Reflect.get(input, key)
    if (typeof value === 'string' && value.trim() !== '') return value
  }
  return undefined
}

// Long paths read as their last part, and a leading `cd <dir> &&` adds nothing.
const shorten = (target: string) =>
  target
    .replace(/^cd\s+\S+\s*(?:&&|;)\s*/, '')
    .replace(/(?<![\w:/.~])(?:~|\.{1,2})?(?:\/[\w.@-]+)+\/([\w.@-]+)/g, '$1')

// A call as a verb, then what it acted on, as in "Ran ls -la" or "Read register.tsx".
export const toolLabel = (call: ToolCall) => {
  const target = field(call.input, TARGET_KEYS)?.split('\n')[0]
  return {
    verb: VERBS[call.tool] ?? call.tool.replace(/^mcp__([^_]+)__/, '$1 '),
    target: target === undefined || /^https?:/.test(target) ? target : shorten(target),
  }
}

const callState = (call: ToolCall): { mark: string; color: Color } =>
  call.isErrored
    ? { mark: '✘', color: palette.bad }
    : call.isInterrupted
      ? { mark: '◌', color: palette.marker }
      : call.isRunning
        ? { mark: '◌', color: palette.heading }
        : { mark: '●', color: palette.ok }

const OUTPUT_LINES = 12

// The text of a result: a string as is, a shell result as its output, anything else as JSON.
const outputText = (output: unknown) => {
  if (output === undefined || output === null) return undefined
  if (typeof output === 'string') return output
  if (typeof output !== 'object') return String(output)
  const shell = [Reflect.get(output, 'stdout'), Reflect.get(output, 'stderr')].filter(
    (part): part is string => typeof part === 'string' && part.trim() !== '',
  )
  return shell.length > 0 ? shell.join('\n') : JSON.stringify(output, null, 2)
}

// An expanded call shows its whole input and the head of its result.
export const callDetail = (call: ToolCall) => {
  const input = field(call.input, TARGET_KEYS) ?? JSON.stringify(call.input, null, 2)
  const lines = (outputText(call.output) ?? '').trimEnd().split('\n').filter((_, n, all) => all.length > 1 || all[0] !== '')
  const more = lines.length - OUTPUT_LINES
  return {
    input,
    output: lines.slice(0, OUTPUT_LINES).join('\n'),
    more: more > 0 ? `+${more} more lines` : undefined,
  }
}

// A group shows its latest calls; the rest wait behind a "+N earlier" line.
export const GROUP_LIMIT = 5

// What the person has clicked open. A reload starts with everything closed.
const openCalls = new Set<string>()
const openGroups = new Set<string>()

const toggle = (set: Set<string>, id: string) => (set.has(id) ? set.delete(id) : set.add(id))

// Tool calls draw as one dim line each, so they don't crowd the reply; a click on a line shows that call.
// ctrl+o still shows the engine's full rows.
const toolRows = (
  $: EngineInterface,
  { Box, Text, Button }: ElementTable<'terminal'>,
  groupId: string,
  calls: readonly (ToolCall & { tool_use_id?: string })[],
) => {
  const press = (set: Set<string>, id: string) => () => {
    toggle(set, id)
    $.ui.invalidate('ui.render')
  }
  const ids = calls.map((call, n) => call.tool_use_id ?? `${groupId}:${n}`)
  const isAll = openGroups.has(groupId) || calls.length <= GROUP_LIMIT
  const first = isAll ? 0 : calls.length - GROUP_LIMIT
  return (
    <Box marginTop={1} flexDirection="column">
      {first === 0 ? null : (
        <Button key={`earlier:${groupId}`} plain onPress={press(openGroups, groupId)}>
          <Text dimColor>{`  +${first} earlier`}</Text>
        </Button>
      )}
      {calls.slice(first).map((call, n) => {
        const id = ids[first + n] ?? groupId
        const { mark, color } = callState(call)
        const { verb, target } = toolLabel(call)
        const isOpen = openCalls.has(id)
        const detail = isOpen ? callDetail(call) : undefined
        return (
          <Box key={`row:${id}`} flexDirection="column">
            <Button key={`call:${id}`} plain onPress={press(openCalls, id)}>
              <Box flexDirection="row">
                <Box width={2} flexShrink={0}>
                  <Text color={color}>{mark}</Text>
                </Box>
                <Box flexGrow={1}>
                  <Text wrap="truncate-end" dimColor={!call.isErrored || undefined}>
                    <Text weight="bold" color={call.isErrored ? palette.bad : undefined}>{verb}</Text>
                    {target === undefined ? null : (
                      <Text color={call.isErrored ? palette.bad : palette.code}>{` ${target}`}</Text>
                    )}
                  </Text>
                </Box>
              </Box>
            </Button>
            {detail === undefined ? null : (
              <Box paddingLeft={2} flexDirection="column">
                <Text color={palette.code}>{detail.input}</Text>
                {detail.output === '' ? null : <Text dimColor>{detail.output}</Text>}
                {detail.more === undefined ? null : <Text dimColor>{detail.more}</Text>}
              </Box>
            )}
          </Box>
        )
      })}
    </Box>
  )
}

export const register: Register = on => {
  on('ui.render', { component: 'ToolUse' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isExpanded) return next(e)
    return toolRows($, $.ui.resolve(e), e.props.tool_use_id, [e.props])
  })

  on('ui.render', { component: 'ToolGroup' }, ($, e, next) => {
    // A failed or interrupted call also clears isCallsOnly; those groups stay compact, the failed call in red.
    const hasFailure = e.props.calls.some(c => c.isErrored || c.isInterrupted)
    if (e.surface !== 'terminal' || e.props.isExpanded || !(e.props.isCallsOnly || hasFailure)) return next(e)
    return toolRows($, $.ui.resolve(e), e.requestId, e.props.calls)
  })

  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isSummary) return next(e)

    const segments = segment(e.props.text)
    if (segments.every(s => s.kind === 'markdown')) return next(e)

    const { Box, Text, Markdown } = $.ui.resolve(e)

    // `base` styles the runs that have no colour of their own: a closing question, a dimmed checks line.
    const inline = (text: string, key: string, base: { color?: Color; isDim?: boolean } = {}) => (
      <Text key={key} color={base.color} dimColor={base.isDim || undefined}>
        {runs(text, palette).map((r, n) => (
          <Text
            key={`${key}-${n}`}
            color={r.color ?? base.color}
            weight={r.weight}
            italic={r.italic}
            dimColor={r.isDim || base.isDim || undefined}
          >
            {r.text}
          </Text>
        ))}
      </Text>
    )

    // Our tree replaces the whole row, so put back the row's own top margin, bullet and indent.
    return (
      <Box flexDirection="row" marginTop={1}>
        <Box width={2} flexShrink={0}>
          <Text>{e.props.isFirstOfReply ? '●' : ' '}</Text>
        </Box>
        <Box flexDirection="column" gap={1} flexGrow={1}>
        {segments.map((s, i) => {
          switch (s.kind) {
            case 'markdown':
              return <Markdown key={`m${i}`} text={s.text} />
            case 'heading':
              return (
                <Text
                  key={`h${i}`}
                  color={s.level <= 2 ? palette.heading : palette.subheading}
                  weight="bold"
                  dimColor={s.isDim || undefined}
                >
                  {s.text}
                </Text>
              )
            case 'lead':
              return (
                <Text key={`l${i}`} color={palette.subheading} weight="bold" dimColor={s.isDim || undefined}>
                  {s.text}
                </Text>
              )
            case 'paragraph':
              return inline(s.text, `p${i}`, { color: s.isAsk ? palette.question : undefined, isDim: s.isDim })
            case 'list':
              return (
                <Box key={`li${i}`} flexDirection="column">
                  {s.items.map((item, n) => {
                    const marker = item.isOrdered ? item.marker : item.depth === 0 ? '•' : '◦'
                    return (
                      <Box key={`li${i}-${n}`} flexDirection="row" paddingLeft={item.depth * 2}>
                        <Text color={palette.marker} dimColor={s.isDim || undefined}>{`${marker} `}</Text>
                        {inline(item.text, `li${i}-${n}-t`, { isDim: s.isDim })}
                      </Box>
                    )
                  })}
                </Box>
              )
            case 'questions':
              return (
                <Box key={`q${i}`} flexDirection="column" borderStyle="round" borderColor={palette.question} paddingX={1}>
                  <Text color={palette.question} weight="bold">
                    {s.title}
                  </Text>
                  {s.items.map((item, n) => (
                    <Box key={`q${i}-${n}`} flexDirection="row">
                      <Text color={palette.question}>{`${n + 1}. `}</Text>
                      {inline(item, `q${i}-${n}-t`)}
                    </Box>
                  ))}
                </Box>
              )
            case 'warning':
              return (
                <Box key={`w${i}`} flexDirection="column" borderStyle="round" borderColor={palette.alert} paddingX={1}>
                  <Text color={palette.alert} weight="bold">
                    Warning
                  </Text>
                  {RICH.test(s.text) || s.text.split('\n').some(l => LIST_ITEM.test(l)) ? (
                    <Markdown text={s.text} />
                  ) : (
                    inline(s.text, `w${i}-t`)
                  )}
                </Box>
              )
          }
        })}
        </Box>
      </Box>
    )
  })
}
