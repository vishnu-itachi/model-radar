export const metrics = {
  coding: 'Coding score',
  frontiercode: 'FrontierCode',
  terminal_bench: 'Terminal-Bench',
  intelligence: 'Intelligence',
  briefcase_elo: 'Briefcase Elo',
  automation: 'Automation',
}

export const domains = {
  coding: ['coding', 'frontiercode', 'terminal_bench'],
  intelligence: ['intelligence', 'coding', 'briefcase_elo'],
  knowledge: ['briefcase_elo', 'automation', 'intelligence'],
  automation: ['automation', 'briefcase_elo', 'intelligence'],
}
export const choices = {
  coding: 'Coding',
  intelligence: 'Intelligence',
  knowledge: 'Knowledge work',
  automation: 'Automation',
}

export function withCoding(model, weight = 60) {
  const { frontiercode: a, terminal_bench: b } = model
  const coding =
    (a == null && weight > 0) || (b == null && weight < 100)
      ? null
      : Number(((weight * (a ?? 0) + (100 - weight) * (b ?? 0)) / 100).toFixed(2))
  return { ...model, coding }
}

export function ranked(models, key, ascending = false) {
  const list = models.filter((m) => m[key] != null).sort((a, b) => b[key] - a[key])
  let rank = 0
  const rows = list.map((m, i) => {
    if (i === 0 || list[i - 1][key] !== m[key]) rank = i + 1
    return { ...m, rank }
  })
  return ascending ? rows.reverse() : rows
}

export function format(key, value) {
  if (value == null) return '—'
  if (key === 'coding') return value.toFixed(2)
  if (key === 'intelligence' || key === 'briefcase_elo') return value.toLocaleString('en-US')
  return value.toFixed(1) + '%'
}

export function date(value) {
  return value
    ? new Date(value).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
    : 'Unknown'
}

export const brands = {
  nemotron: ['nvidia-color', 'NVIDIA'],
  gemma: ['gemma-color', 'Google'],
  hy: ['hunyuan-color', 'Tencent'],
  lfm: ['liquid', 'Liquid AI'],
  muse: ['meta-color', 'Meta'],

  copilot: ['copilot-color', 'GitHub'],
  claude: ['claude-color', 'Anthropic'],
  opus: ['claude-color', 'Anthropic'],
  sonnet: ['claude-color', 'Anthropic'],
  gemini: ['gemini-color', 'Google'],
  gpt: ['openai', 'OpenAI'],
  grok: ['grok', 'xAI'],
  llama: ['meta-color', 'Meta'],
  kimi: ['kimi-color', 'Moonshot AI'],
  deepseek: ['deepseek-color', 'DeepSeek'],
  glm: ['zai', 'Z.ai'],
  qwen: ['qwen-color', 'Alibaba'],
  mimo: ['xiaomimimo', 'Xiaomi'],
  minimax: ['minimax-color', 'MiniMax'],
}

export function comparisonUrl(names, weight, board) {
  const params = new URLSearchParams()
  for (const name of names) params.append('model', name)
  if (board) params.set('board', board)
  if (weight !== 60) params.set('weight', weight)
  return './compare.html?' + params
}

export function boardMetrics(feed) {
  return Object.fromEntries(Object.entries(feed.metrics).map(([key, [label]]) => [key, label]))
}

export function measured(feed) {
  return feed.rows.map((row) => ({ ...row, source_url: feed.url }))
}

export function scoreText(feed, key, value) {
  if (!feed) return format(key, value)
  if (value == null) return '—'
  const unit = feed.metrics[key][1]
  return (
    value.toLocaleString('en-US', { maximumFractionDigits: 3 }) +
    (unit === '%' ? '%' : unit === 'tokens/s' ? ' t/s' : '')
  )
}

export function showBar(feed, key) {
  return feed ? feed.metrics[key][1] === '%' : key !== 'briefcase_elo'
}
