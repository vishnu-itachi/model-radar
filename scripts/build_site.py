#!/usr/bin/env python3
"""Build the static dashboard payload: scored free-model catalog + dated AA evidence.

Scoring is transparent and dated. AA benchmark evidence comes from the dated
snapshot CSVs; catalog quality (context, tool calls, access class) refreshes
with each tracker run, so the best free pick updates daily.
"""
import argparse, csv, datetime as dt, json, math, pathlib, re, shutil
from free_scores import add_references
from modalities import model_modalities
ROOT=pathlib.Path(__file__).resolve().parents[1]
AA_AS_OF='2026-11-11'
WEIGHTS={'evidence':0.35,'access':0.20,'context':0.20,'tools':0.15,'visibility':0.10}
# Access class -> score. "Free" here means usable at $0; plan-bundled catalogs
# list $0 because usage is bundled inside a paid subscription, so they score 0.
ACCESS={'opencode_free':1.0,'openrouter_free':0.75,'provider_free':0.40,'plan_bundled':0.0}
CLASS_LABEL={'opencode_free':'OpenCode $0 listing','openrouter_free':'OpenRouter $0 listing','provider_free':'Provider $0 listing','plan_bundled':'Plan-bundled ($0 with paid plan)'}
PLAN_RE=re.compile(r'plan|coding',re.I)

def norm(s): return re.sub(r'[^a-z0-9]','',(s or '').lower())
def fnum(x):
    try: return float(x)
    except (TypeError, ValueError): return None

def ctx_score(ctx):
    if not ctx or ctx<=0: return 0.0
    lo,hi=math.log10(8192),math.log10(1048576)
    return min(1.0,max(0.0,(math.log10(ctx)-lo)/(hi-lo)))

def load_aa_rows():
    rows={}
    path=ROOT/'data'/f'aa_scores_{AA_AS_OF}.csv'
    if path.exists():
        with path.open(newline='') as f:
            for r in csv.DictReader(f):
                fc,tb=fnum(r.get('frontiercode_aa_2_pct')),fnum(r.get('terminal_bench_4_pct'))
                elo=fnum(r.get('briefcase_elo'))
                comp=round(.6*fc+.4*tb,2) if fc is not None and tb is not None else None
                rows[norm(r.get('model',''))]={
                    'model':r.get('model'), 'coding_composite':comp, 'briefcase_elo':elo,
                    'frontiercode':fc, 'terminal_bench':tb,
                    'intelligence':fnum(r.get('artificial_analysis_intelligence_v5')),
                    'automation':fnum(r.get('automationbench_pct')),
                    'source_url':r.get('source_url') or ''
                }
    return rows

def benchmark_rows(aa_rows):
    """Include extra tested configurations without attaching results to free routes."""
    results = aa_rows.copy()
    path = ROOT/'data'/f'aa_free_variant_comparables_{AA_AS_OF}.csv'
    if path.exists():
        with path.open(newline='') as f:
            for r in csv.DictReader(f):
                key = norm(r['aa_variant'])
                if not key or key in results:
                    continue
                fc, tb = fnum(r['frontiercode_aa_2_pct']), fnum(r['terminal_bench_4_pct'])
                results[key] = {
                    'model': r['aa_variant'], 'frontiercode': fc, 'terminal_bench': tb,
                    'coding_composite': round(.6*fc+.4*tb, 2) if None not in (fc, tb) else None,
                    'intelligence': fnum(r['intelligence_v5']), 'briefcase_elo': fnum(r['briefcase_elo']),
                    'automation': None, 'source_url': r['source_url']
                }
    return list(results.values())

def load_aliases(aa_rows):
    """Hand-curated catalog-variant -> AA-row matches (from the comparables CSV)."""
    alias={}
    path=ROOT/'data'/f'aa_free_variant_comparables_{AA_AS_OF}.csv'
    if path.exists():
        with path.open(newline='') as f:
            for r in csv.DictReader(f):
                target=aa_rows.get(norm(r.get('aa_variant','')))
                if target: alias[norm(r.get('catalog_variant',''))]=target
    return alias

def match_evidence(name,model_id,aa_rows,aliases):
    """Exact normalized match only; free suffixes are stripped first."""
    base=norm(name) or norm(model_id.rsplit('/',1)[-1])
    for cand in (base,re.sub(r'free$','',base)):
        row=aliases.get(cand) or aa_rows.get(cand)
        if row: return row,'name reference only'
    return None,''

def evidence_score(row):
    """0..1 from AA evidence; partial evidence is discounted 20%."""
    if not row: return 0.0
    coding,e,b=None,row.get('coding_composite'),row.get('briefcase_elo')
    cn=min(1.0,e/45.0) if e is not None else None
    bn=min(1.0,max(0.0,(b-1400.0)/300.0)) if b is not None else None
    if cn is not None and bn is not None: return 0.6*cn+0.4*bn
    if cn is not None: return 0.8*cn
    if bn is not None: return 0.8*bn
    return 0.0

def classify(mid,source):
    provider=mid.split('/',1)[0]
    if source=='openrouter': return 'openrouter_free'
    if provider=='opencode': return 'opencode_free'
    if provider=='opencode-go' or PLAN_RE.search(provider): return 'plan_bundled'
    return 'provider_free'

def vis_score(v): return 1.0 if v is True else (0.3 if v is False else 0.5)
def tools_score(v): return 1.0 if v is True else (0.0 if v is False else 0.5)

def score_model(m,aa_rows,aliases):
    row,how=match_evidence(m.get('name'),m['id'],aa_rows,aliases)
    ev=evidence_score(row)
    cls=classify(m['id'],m.get('source',''))
    parts={'evidence':ev,'access':ACCESS[cls],'context':ctx_score(m.get('context')),
           'tools':tools_score(m.get('tool_call')),'visibility':vis_score(m.get('visible_in_local_opencode'))}
    total=round(100*sum(WEIGHTS[k]*v for k,v in parts.items()),1)
    m.update({'score':total,'free_class':cls,'free_class_label':CLASS_LABEL[cls],
              'score_parts':{k:round(v,3) for k,v in parts.items()},
              'aa_match':({'model':row['model'],'coding_composite':row.get('coding_composite'),
                           'briefcase_elo':row.get('briefcase_elo'),'source_url':row.get('source_url'),'match':how} if row else None)})
    return m

def pick_why(m):
    bits=[]
    if m.get('aa_match'):
        bits.append(f"AA evidence: {m['aa_match']['model']}")
        if m['aa_match'].get('coding_composite') is not None: bits.append(f"coding composite {m['aa_match']['coding_composite']}")
        if m['aa_match'].get('briefcase_elo'): bits.append(f"Briefcase Elo {int(m['aa_match']['briefcase_elo'])}")
    else: bits.append('no matched AA benchmark in the dated snapshot')
    if m.get('context'): bits.append(f"{m['context']:,}-token context")
    bits.append('tool calls advertised' if m.get('tool_call') is True else 'tool-call support unverified' if m.get('tool_call') is None else 'no advertised tool calls')
    bits.append(m['free_class_label'].lower())
    return ' · '.join(bits)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--input',default=None,help='catalog snapshot JSON (defaults to latest, then dated snapshot)')
    ap.add_argument('--out',default='public',help='site output directory')
    args=ap.parse_args()
    src=pathlib.Path(args.input) if args.input else ROOT/'data'/'free-models-latest.json'
    if not args.input and not src.exists(): src=ROOT/'data'/f'free-models-{AA_AS_OF}.json'
    snapshot=json.loads(src.read_text())
    aa_rows=load_aa_rows(); aliases=load_aliases(aa_rows)
    models=[dict(v,id=k) for k,v in snapshot.get('models',{}).items()]
    models=[score_model(m,aa_rows,aliases) for m in models]
    for m in models:
        m['modalities'] = model_modalities(m)
    true_free=[m for m in models if m['free_class']!='plan_bundled']
    sources = snapshot.get('sources', {})
    has_current_scan = all(sources.get(source) == 'ok' for source in ('opencode', 'openrouter'))
    t3_models = [m for m in models if has_current_scan and m.get('t3_route') in ('opencode', 'openrouter')]
    by_score=lambda ms:sorted(ms,key=lambda m:(-m['score'],m['id']))
    top=by_score(t3_models)[:10]
    def best(key,ms=t3_models):
        if key=='coding_composite':
            pool=[m for m in ms if (m.get('aa_match') or {}).get('coding_composite') is not None]
            pool=sorted(pool,key=lambda m:(-m['aa_match']['coding_composite'],-m['score'],m['id']))
        elif key=='briefcase_elo':
            pool=[m for m in ms if (m.get('aa_match') or {}).get('briefcase_elo') is not None]
            pool=sorted(pool,key=lambda m:(-m['aa_match']['briefcase_elo'],-m['score'],m['id']))
        elif key=='context':
            pool=sorted(ms,key=lambda m:(-(m.get('context') or 0),-m['score'],m['id']))
        elif key=='ready':
            pool=by_score([m for m in ms if m.get('visible_in_local_opencode') is True])
        return pool[0] if pool else None
    coding,know,ctxb,ready=best('coding_composite'),best('briefcase_elo'),best('context'),best('ready')
    headline=top[0] if top else None
    for m in (coding,know,ctxb,ready):
        if m: m['why']=pick_why(m)
    # 'top' and 'categories' carry the full model rows so the UI can render details
    picks={
      'headline':(dict(id=headline['id'],name=headline.get('name'),score=headline['score'],why=pick_why(headline),
                       free_class_label=headline['free_class_label'],context=headline.get('context'),
                       tool_call=headline.get('tool_call'),aa_match=headline.get('aa_match')) if headline else None),
      'top':top,
      'categories':{'coding':coding,'knowledge':know,'long_context':ctxb,'ready':ready}}
    class_counts={c:sum(1 for m in models if m['free_class']==c) for c in CLASS_LABEL}
    daily_path = ROOT/'data'/'daily'/'benchmarks.json'
    daily = json.loads(daily_path.read_text()) if daily_path.exists() else None
    references = {}
    if daily:
        for source, feed in daily['boards'].items():
            for row in feed['rows']:
                references.setdefault(row['model'].casefold(), set()).add(source)
        for m in models:
            # Only link exact display names. Keep route scores independent.
            m['references'] = sorted(references.get((m.get('name') or '').casefold(), set()))
    payload={
      'daily':daily,
      'checked_at':snapshot.get('checked_at'),
      'built_at':dt.datetime.now(dt.timezone.utc).isoformat(),
      'sources':snapshot.get('sources',{}),
      'count':len(models),
      'source_counts':{s:sum(1 for x in models if x.get('source')==s) for s in sorted({x.get('source') for x in models})},
      'modality_missing':sum(1 for x in models if None in x['modalities'].values()),
      'local_visible_count':sum(1 for x in models if x.get('visible_in_local_opencode') is True),
      'true_free_count':len(true_free),
      'class_counts':class_counts,
      'models':sorted(models,key=lambda m:(-m['score'],m['id'])),
      'best_picks':picks,
      'scoring':{'weights':WEIGHTS,'aa_as_of':AA_AS_OF,
        'notes':['Evidence (35%): matched AA coding composite (60/40 FrontierCode/Terminal-Bench) and Briefcase Elo from the dated snapshot; unmatched models score 0 here, so benchmark-backed models win ties.',
                 'Access (20%): OpenCode $0 listings 1.0, OpenRouter $0 listings 0.75, other provider $0 listings 0.40, plan-bundled catalogs 0.0.',
                 'Context (20%): log scale from 8k to 1M tokens. Tools (15%): advertised tool calling. Visibility (10%): present in the local OpenCode scan of this snapshot.',
                 'Matches are exact-name or hand-curated from the comparables CSV; no substitution between paid Max/Pro variants and free aliases.']},
      'aa_as_of':AA_AS_OF,
      'benchmarks':benchmark_rows(aa_rows),
      'aa_rankings':{
        'coding':sorted((r for r in aa_rows.values() if r.get('coding_composite') is not None),key=lambda r:r['coding_composite'],reverse=True),
        'knowledge_work':sorted((r for r in aa_rows.values() if r.get('briefcase_elo')),key=lambda r:r['briefcase_elo'],reverse=True)}}
    out=pathlib.Path(args.out); (out/'data').mkdir(parents=True,exist_ok=True)
    (out/'data'/'dashboard.json').write_text(json.dumps(payload,indent=2)+'\n', encoding='utf-8')
    t3_payload = {
        'checked_at': snapshot.get('checked_at') if has_current_scan else None,
        'models': [
            {
                'id': m['id'],
                'name': m.get('name') or m['id'],
                'route': m['t3_route'],
                'references': m.get('references', []),
                'context': m.get('context'),
                'modalities': m['modalities'],
                'date': m.get('listed_date') if m['t3_route'] == 'openrouter' else m.get('release_date'),
            }
            for m in t3_models
        ],
    }
    add_references(t3_payload['models'], daily)
    (out/'data'/'t3-models.json').write_text(json.dumps(t3_payload, indent=2)+'\n', encoding='utf-8')
    # Publish only the launcher and examples, never a user's local router configuration.
    for template in ('radar_router.py', 'litellm.yaml', 'opencode.example.json'):
        shutil.copyfile(ROOT / 'router' / template, out / 'data' / template)
    print(f"Built {out/'data'/'dashboard.json'} with {len(models)} catalog entries")
    print(f"Built T3 Code shortlist with {len(t3_models)} provider-listed candidates")
if __name__=='__main__': main()
