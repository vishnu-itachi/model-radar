"""Link free routes to named benchmark references without claiming route parity."""
import re
from collections import defaultdict

# Preserve model size, version, date and variant. Only remove provider and access labels.
def normalized(text):
    return re.sub(r'[\s_-]+', '', text.casefold())


def display_name(model):
    name = model['name']
    if model['route'] == 'openrouter':
        name = name.split(': ', 1)[-1]
    return re.sub(r'\s+\(?free\)?$', '', name, flags=re.I).strip()


def build_index(boards):
    index = defaultdict(lambda: defaultdict(list))
    for key, board in boards.items():
        for row in board['rows']:
            name = row['model']
            if key == 'aa':
                # Keep the full effort configuration on each measurement.
                name = re.sub(r' \((Max|High|Xhigh|Low|Medium|Reasoning|Non-reasoning)\)$', '', name)
            elif key == 'terminal':
                name = name.rsplit(' (', 1)[0]
            elif key == 'swe':
                name = re.sub(r' \([^)]+\) (low|medium|high|xhigh|max|none)$', '', name)
            elif key == 'bfcl':
                name = re.sub(r' \((FC|Prompt)\)$', '', name)
            index[key][normalized(name)].append(row)
    return index


def add_references(models, daily):
    boards = (daily or {}).get('boards', {})
    index = build_index(boards)
    for m in models:
        label = display_name(m)
        slug = m['id'].split('/')[-1].removesuffix(':free').removesuffix('-free')
        names = {normalized(label)}
        if m['route'] == 'openrouter':
            names.add(normalized(slug))
        if normalized(label) == 'nemotron3.5lightning':
            names.add(normalized('nemotron-3.5-lightning-30b-a3b'))
        if normalized(label) == 'hy4flash':
            names.add(normalized('Tencent Hy4 Flash'))
        m['display'] = label
        m['access'] = ('https://openrouter.ai/' + m['id'].removeprefix('openrouter/')
                       if m['route'] == 'openrouter' else 'https://opencode.ai/console/models')
        m['scores'] = []
        for key, board in boards.items():
            matches = [row for name in names for row in index[key].get(name, [])]
            # Multiple harnesses or editions have no defensible single winning score.
            if not matches or (key != 'aa' and len(matches) != 1):
                continue
            for field, (metric, unit) in board['metrics'].items():
                runs = sorted((r[field], r['model']) for r in matches if r.get(field) is not None)
                if not runs or unit == 'count':
                    continue
                title = {
                    ('terminal','accuracy'): 'Terminal',
                    ('swe','score'): 'Repo repair',
                    ('arena','rating'): 'Writing',
                    ('mmmu','overall'): 'Vision',
                    ('livebench','IF'): 'Instructions',
                }.get((key,field), metric)
                m['scores'].append(dict(domain=title, field=field, value=runs[0][0], upper=runs[-1][0], unit=unit,
                                        source=key, title=board['title'], checked=board['checked'],
                                        tested=runs[0][1], runs=runs, url=board['url']))
        m['scores'].sort(key=lambda result: (result['field'] == 'speed', result['source'] != 'aa'))
