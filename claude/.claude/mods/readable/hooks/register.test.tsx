import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import { callDetail, toolLabel } from './register'

const engine = (on: On) =>
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)

const reply = (text: string) =>
  ({
    plugin: 'readable',
    surface: 'terminal',
    component: 'AssistantMessage',
    requestId: 'msg',
    props: { text, isFirstOfReply: true },
  }) as const

test('a reply of only tables and links is left to the engine', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('| a | b |\n| - | - |\n| 1 | 2 |\n\nSee [docs](https://example.com).'))

  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('headings are coloured and questions go in a box', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(
    reply('## Plan\n\nSome **text**.\n\n**Diffs:** keep\n\nQuestions:\n1. Which flavour?\n2. Ship it?'),
  )

  const heading = await ui.find({ type: 'Text', text: /^Plan$/ })
  expect(heading?.props.color).toBe('claude')
  expect((await ui.find({ type: 'Text', text: /^Questions$/ }))?.props.color).toBe('warning')
  expect((await ui.find({ type: 'Text', text: /^Ship it\?$/ }))?.text).toBe('Ship it?')
  expect(await ui.find({ type: 'Text', text: 'engine' })).toBeUndefined()
  await ui.unmount()
})

test('a numbered list that is not all questions is a plain list', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('# Steps\n\n1. Build it.\n2. Ship it?'))

  expect(await ui.find({ type: 'Text', text: /^Questions$/ })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /^2\. $/ }))?.props.color).toBe('suggestion')
  expect(await ui.find({ type: 'Text', text: 'Ship it?' })).toBeDefined()
  await ui.unmount()
})

test('inline code, bold, bullets and status words are coloured', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('Edit `a.ts` **now**.\n\n- tests pass\n  - lint failed'))

  expect((await ui.find({ type: 'Text', text: /^a\.ts$/ }))?.props.color).toBe('permission')
  expect((await ui.find({ type: 'Text', text: /^now$/ }))?.props.color).toBe('merged')
  expect((await ui.find({ type: 'Text', text: /^• $/ }))?.props.color).toBe('suggestion')
  expect((await ui.find({ type: 'Text', text: /^◦ $/ }))?.props.color).toBe('suggestion')
  expect((await ui.find({ type: 'Text', text: /^pass$/ }))?.props.color).toBe('success')
  expect((await ui.find({ type: 'Text', text: /^failed$/ }))?.props.color).toBe('error')
  await ui.unmount()

  const capitals = await $.ui.mount(reply('## Done\n\nFixed it. Errors remain.'))
  expect((await capitals.find({ type: 'Text', text: /^Fixed$/ }))?.props.color).toBe('success')
  expect((await capitals.find({ type: 'Text', text: /^Errors$/ }))?.props.color).toBe('error')
  await capitals.unmount()
})

test('a paragraph with a link keeps the engine renderer', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Hi\n\nRead [this](https://example.com) **now**.'))

  expect((await ui.find({ type: 'Markdown' }))?.text).toBe('Read [this](https://example.com) **now**.')
  await ui.unmount()
})

test('colours follow the person\'s theme', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nRun `x`, tests pass.\n\n1. Ship it?'))

  expect((await ui.find({ type: 'Text', text: /^Plan$/ }))?.props.color).toBe('claude')
  expect((await ui.find({ type: 'Text', text: /^x$/ }))?.props.color).toBe('permission')
  expect((await ui.find({ type: 'Text', text: /^pass$/ }))?.props.color).toBe('success')
  expect((await ui.find({ type: 'Text', text: /^Questions$/ }))?.props.color).toBe('warning')
  await ui.unmount()
})

test('a coloured reply keeps the row\'s bullet and top margin', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nText.'))

  expect(await ui.find({ type: 'Text', text: /^●$/ })).toBeDefined()
  expect((await ui.find({ type: 'Box' }))?.props.marginTop).toBe(1)
  await ui.unmount()
})

test('a bold "Questions:" title is the box title, drawn once', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('**Questions:**\n1. Which flavour?\n2. Ship it?'))

  const titles = await ui.findAll({ type: 'Text', text: /^Questions:?$/ })
  expect(titles).toHaveLength(1)
  expect(titles[0]?.props.color).toBe('warning')
  await ui.unmount()
})

test('a blank line between the title and its questions keeps one title', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('Questions:\n\n1. Which flavour?\n2. Ship it?'))

  const titles = await ui.findAll({ type: 'Text', text: /^Questions:?$/ })
  expect(titles).toHaveLength(1)
  expect(titles[0]?.props.color).toBe('warning')
  await ui.unmount()
})

test('an indented detail line stays with its question', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('1. Which flavour?\n   Vanilla is the default.\n2. Ship it?'))

  expect(await ui.findAll({ type: 'Text', text: /^Questions$/ })).toHaveLength(1)
  expect(await ui.find({ type: 'Text', text: /^2\. $/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Vanilla is the default\./ })).toBeDefined()
  await ui.unmount()
})

test('a question with a bracketed recommendation still goes in the box', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('Questions:\n1. Which flavour? (Recommend vanilla.)\n2. Ship it?'))

  expect((await ui.find({ type: 'Text', text: /^Questions$/ }))?.props.color).toBe('warning')
  expect(await ui.find({ type: 'Text', text: /Recommend vanilla\./ })).toBeDefined()
  await ui.unmount()
})

test('a recommendation with brackets inside, or two notes, still counts as a question', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('Questions:\n1. Which API? (Recommend fetch(), it is built in.)\n2. Ship it? (Recommend yes.) (lint is green)'))

  expect((await ui.find({ type: 'Text', text: /^Questions$/ }))?.props.color).toBe('warning')
  await ui.unmount()
})

test('under a "Questions:" title, an item that does not end in a question mark still goes in the box', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('Questions:\n1. Which flavour?\n2. What copy? For example, "Spendable balance". (please send it)\n3. Ship it? (yes)'))

  expect((await ui.find({ type: 'Text', text: /^Questions$/ }))?.props.color).toBe('warning')
  expect(await ui.find({ type: 'Text', text: /^3\. $/ })).toBeDefined()
  await ui.unmount()
})

test('a question mark earlier in the text does not make it a question', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('1. Did it build? (yes) then I ran tests (all green)\n2. Ship it?'))

  expect(await ui.find({ type: 'Text', text: /^Questions$/ })).toBeUndefined()
  await ui.unmount()
})

test('a numbered list ending in a bracket without a question is a plain list', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('# Steps\n\n1. Build it (fast).\n2. Ship it?'))

  expect(await ui.find({ type: 'Text', text: /^Questions$/ })).toBeUndefined()
  await ui.unmount()
})

test('a warning paragraph goes in a red box', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nDone.\n\n**Warning:** the key is in plain text.'))

  expect((await ui.find({ type: 'Text', text: /^Warning$/ }))?.props.color).toBe('error')
  expect(await ui.find({ type: 'Text', text: /\*\*/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /the key is in plain text\./ })).toBeDefined()
  await ui.unmount()
})

test('a warning with a link, a list or its label on its own line keeps its box', async ($, on) => {
  engine(on)
  for (const text of [
    '## Plan\n\n**Warning:** the token is exposed at https://example.com/settings.',
    '## Plan\n\n**Warning:** these files will be overwritten:\n- a.json\n- b.json',
    '## Plan\n\n**Warning:**\nThis drops the prod table.',
  ]) {
    const ui = await $.ui.mount(reply(text))
    expect((await ui.find({ type: 'Text', text: /^Warning$/ }))?.props.color).toBe('error')
    expect(await ui.find({ type: 'Text', text: /^Warning:$/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('a paragraph that only mentions a warning stays plain', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nThe validator gave one **Warning:** no icon.'))

  expect(await ui.find({ type: 'Text', text: /^Warning$/ })).toBeUndefined()
  await ui.unmount()
})

test('inline code inside bold is drawn as code, without backticks', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nThen **run `x` now**.\n\n**Use `y`:**'))

  expect(await ui.find({ type: 'Text', text: /`/ })).toBeUndefined()
  const code = await ui.find({ type: 'Text', text: /^x$/ })
  expect(code?.props.color).toBe('permission')
  expect(code?.props.weight).toBe('bold')
  await ui.unmount()
})

test('a closing question is drawn in the question colour', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nWhy now? Because.\n\nWant me to commit?'))

  expect((await ui.find({ type: 'Text', text: /^Want me to commit\?$/ }))?.props.color).toBe('warning')
  expect((await ui.find({ type: 'Text', text: /^Why now\? Because\.$/ }))?.props.color).toBeUndefined()
  await ui.unmount()
})

test('a closing paragraph with an earlier question is not drawn as a question', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nWhy did it fail? (timeout) I raised the retry limit (now 5)'))

  const ask = await ui.find({ type: 'Text', text: /^Why did it fail/ })
  expect(ask).toBeDefined()
  expect(ask?.props.color).toBeUndefined()
  await ui.unmount()
})

test('a closing question with a bracketed recommendation is drawn in the question colour', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nWant me to commit? (Recommend yes.)'))

  expect((await ui.find({ type: 'Text', text: /^Want me to commit\? $/ }))?.props.color).toBe('warning')
  await ui.unmount()
})

test('text in brackets is dimmed', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nShip it (once **lint** is green) today.'))

  expect((await ui.find({ type: 'Text', text: /^once $/ }))?.props.dimColor).toBe(true)
  expect((await ui.find({ type: 'Text', text: /^lint$/ }))?.props.dimColor).toBe(true)
  expect((await ui.find({ type: 'Text', text: /^Ship it $/ }))?.props.dimColor).toBeUndefined()
  await ui.unmount()
})

test('a checks section is dimmed unless something failed', async ($, on) => {
  engine(on)
  const quiet = await $.ui.mount(reply('## Done\n\nFixed it.\n\nChecks:\n- tests: 11 pass, 0 fail\n- lint clean'))

  expect((await quiet.find({ type: 'Text', text: /^Checks:$/ }))?.props.dimColor).toBe(true)
  for (const marker of await quiet.findAll({ type: 'Text', text: /^• $/ })) expect(marker.props.dimColor).toBe(true)
  expect((await quiet.find({ type: 'Text', text: /^Fixed it\.$/ }))?.props.dimColor).toBeUndefined()
  await quiet.unmount()

  const loud = await $.ui.mount(reply('## Done\n\nChecks:\n- tests: 2 failed'))
  expect((await loud.find({ type: 'Text', text: /^• $/ }))?.props.dimColor).toBeUndefined()
  await loud.unmount()
})

test('plain-text paths and identifiers are drawn as code', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(
    reply('## Plan\n\nEdit hooks/register.tsx:12 and ~/.claude/settings.json, then call segmentText in plugin.json via run_tests and render(). Light/dark stays plain, e.g. this.'),
  )

  for (const code of ['hooks/register.tsx:12', '~/.claude/settings.json', 'segmentText', 'plugin.json', 'run_tests', 'render()'])
    expect((await ui.find({ type: 'Text', text: exactly(code) }))?.props.color).toBe('permission')
  expect(await ui.find({ type: 'Text', text: /^Light\/dark$/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /^e\.g$/ })).toBeUndefined()
  await ui.unmount()
})

test('numbers and arrows are coloured', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(reply('## Plan\n\nTook 4s for 11 files at 35%, b3f3b56 → main, v1 -> v2.'))

  for (const n of ['4s', '11', '35%']) expect((await ui.find({ type: 'Text', text: exactly(n) }))?.props.color).toBe('planMode')
  expect(await ui.find({ type: 'Text', text: /^3$/ })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /^→$/ }))?.props.color).toBe('suggestion')
  expect((await ui.find({ type: 'Text', text: /^->$/ }))?.props.color).toBe('suggestion')
  await ui.unmount()
})

const toolCall = (isExpanded: boolean) =>
  ({
    plugin: 'readable',
    surface: 'terminal',
    component: 'ToolUse',
    requestId: 'call',
    viewport: { columns: 100, rows: 40 },
    props: {
      tool_use_id: 'call',
      tool: 'Bash',
      input: { command: 'ls -la\necho two' },
      isRunning: false,
      isErrored: false,
      isInterrupted: false,
      isExpanded,
    },
  }) as const

test('a collapsed tool call is one line', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(toolCall(false))

  expect((await ui.find({ type: 'Text', text: /^Ran$/ }))?.props.weight).toBe('bold')
  expect((await ui.find({ type: 'Text', text: /^ ls -la$/ }))?.props.color).toBe('permission')
  expect((await ui.find({ type: 'Text', text: /^●$/ }))?.props.color).toBe('success')
  expect(await ui.find({ type: 'Text', text: 'engine' })).toBeUndefined()
  await ui.unmount()
})

test('an expanded tool call is left to the engine', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(toolCall(true))

  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('tool labels drop a leading cd and keep only the last part of a path', async () => {
  const label = (input: unknown) => toolLabel({ tool: 'Bash', input, isRunning: false, isErrored: false, isInterrupted: false })
  expect(label({ command: 'cd /a/b && ls /Users/sam/x/hooks' }).target).toBe('ls hooks')
  expect(label({ command: 'curl https://example.com/a/b' }).target).toBe('curl https://example.com/a/b')
})

test('a group with a failed call stays one line, the failed call in red', async ($, on) => {
  engine(on)
  const call = { tool: 'Bash', isRunning: false, isInterrupted: false }
  const ui = await $.ui.mount({
    plugin: 'readable',
    surface: 'terminal',
    component: 'ToolGroup',
    requestId: 'group',
    viewport: { columns: 100, rows: 40 },
    props: {
      calls: [
        { ...call, tool_use_id: 'a', input: { command: 'ls' }, isErrored: false },
        { ...call, tool_use_id: 'b', input: { command: 'cat missing.txt' }, isErrored: true },
      ],
      isActive: false,
      isExpanded: false,
      isCallsOnly: false,
    },
  })

  expect((await ui.find({ type: 'Text', text: /^ ls$/ }))?.props.color).toBe('permission')
  expect((await ui.find({ type: 'Text', text: /^ cat missing\.txt$/ }))?.props.color).toBe('error')
  expect((await ui.find({ type: 'Text', text: /^✘$/ }))?.props.color).toBe('error')
  expect(await ui.find({ type: 'Text', text: 'engine' })).toBeUndefined()
  await ui.unmount()
})

const group = (calls: readonly string[]) =>
  ({
    plugin: 'readable',
    surface: 'terminal',
    component: 'ToolGroup',
    requestId: 'group',
    viewport: { columns: 50, rows: 40 },
    props: {
      calls: calls.map(word => ({
        tool: 'Bash',
        isRunning: false,
        isErrored: false,
        isInterrupted: false,
        tool_use_id: word,
        input: { command: `echo ${word}` },
        output: { stdout: word, stderr: '' },
      })),
      isActive: false,
      isExpanded: false,
      isCallsOnly: true,
    },
  }) as const

test('a group draws one line per call', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(group(['one', 'two', 'three']))

  for (const word of ['one', 'two', 'three']) expect(await ui.find({ type: 'Text', text: exactly(` echo ${word}`) })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /earlier/ })).toBeUndefined()
  await ui.unmount()
})

test('a long group shows its latest calls, and a click on the count shows the rest', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(group(['one', 'two', 'three', 'four', 'five', 'six', 'seven']))

  expect((await ui.find({ type: 'Text', text: /earlier/ }))?.text).toBe('  +2 earlier')
  expect(await ui.find({ type: 'Text', text: exactly(' echo two') })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: exactly(' echo seven') })).toBeDefined()
  await ui.press({ key: 'earlier:group' })
  expect(await ui.find({ type: 'Text', text: exactly(' echo one') })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /earlier/ })).toBeUndefined()
  await ui.unmount()
})

test('a click on a call shows its input and output, and a second click hides them', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(group(['one', 'two']))

  expect(await ui.find({ type: 'Text', text: exactly('echo two') })).toBeUndefined()
  await ui.press({ key: 'call:two' })
  expect(await ui.find({ type: 'Text', text: exactly('echo two') })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: exactly('two') })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: exactly('echo one') })).toBeUndefined()
  await ui.press({ key: 'call:two' })
  expect(await ui.find({ type: 'Text', text: exactly('echo two') })).toBeUndefined()
  await ui.unmount()
})

test('an expanded call keeps the head of a long result', () => {
  const output = { stdout: Array.from({ length: 20 }, (_, n) => `line ${n}`).join('\n'), stderr: '' }
  const detail = callDetail({ tool: 'Bash', input: { command: 'seq 20' }, isRunning: false, isErrored: false, isInterrupted: false, output })
  expect(detail.output.split('\n').length).toBe(12)
  expect(detail.more).toBe('+8 more lines')
})

test('a running call is one line with a hollow mark', async ($, on) => {
  engine(on)
  const running = toolCall(false)
  const ui = await $.ui.mount({ ...running, props: { ...running.props, isRunning: true } })

  expect((await ui.find({ type: 'Text', text: /^◌$/ }))?.props.color).toBe('claude')
  expect(await ui.find({ type: 'Text', text: exactly(' ls -la') })).toBeDefined()
  await ui.unmount()
})
