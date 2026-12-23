const labels = {
  text: 'Text',
  image: 'Image',
  audio: 'Audio',
  video: 'Video',
  pdf: 'PDF',
  file: 'File',
  embedding: 'Embedding',
}

function textOnly(modalities) {
  return [modalities?.input, modalities?.output].every((kinds) => kinds?.length === 1 && kinds[0] === 'text')
}

export function matchesModality(model, filter) {
  const { modalities } = model
  if (!filter) return true
  if (filter === 'text-only') return textOnly(modalities)
  if (filter === 'unknown') return !modalities?.input?.length || !modalities?.output?.length
  const [direction, kind] = filter.split(':')
  return modalities?.[direction]?.includes(kind) ?? false
}

export function ModalityFilter({ models, value, onChange }) {
  return (
    <select aria-label="Modality" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">All modalities</option>
      <option value="text-only">Text only</option>
      {['input', 'output'].map((direction) => (
        <optgroup key={direction} label={direction === 'input' ? 'Accepts' : 'Produces'}>
          {Object.entries(labels)
            .filter(([kind]) => models.some((model) => matchesModality(model, direction + ':' + kind)))
            .map(([kind, label]) => (
              <option key={kind} value={direction + ':' + kind}>
                {kind === 'image' && direction === 'input' ? 'Vision (image input)' : label + ' ' + direction}
              </option>
            ))}
        </optgroup>
      ))}
      <option value="unknown">Unreported modalities</option>
    </select>
  )
}

export function ModelModalities({ modalities }) {
  if (textOnly(modalities)) return <span className="model-modalities">Text only</span>
  if (!modalities?.input && !modalities?.output) {
    return <span className="model-modalities">Modalities unreported</span>
  }
  return (
    <span className="model-modalities">
      <span>
        <b>In</b> {describe(modalities.input)}
      </span>
      <span>
        <b>Out</b> {describe(modalities.output)}
      </span>
    </span>
  )
}

function describe(kinds) {
  return kinds?.length ? kinds.map((kind) => labels[kind] ?? kind).join(' + ') : 'Unreported'
}
