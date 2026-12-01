import re,sys,collections,json
S=sys.argv[1]
commits=[];cur=None
for line in open(S+'/numstat.txt',encoding='utf-8'):
    line=line.rstrip('\n')
    if line.startswith('@@'):
        h,d,s=line[2:].split('|',2); cur={'h':h,'d':d,'s':s,'f':[]}; commits.append(cur)
    elif line.strip() and cur is not None:
        a,dl,p=line.split('\t',2)
        a=0 if a=='-' else int(a); dl=0 if dl=='-' else int(dl)
        cur['f'].append((p,a,dl))
def bucket(p):
    if p.startswith('supabase/migrations/'): return 'sql'
    if p.startswith('supabase/tests/') or p.startswith('app/tests/') or p.startswith('packages/rules-core/src/') and '.test.' in p or '.test.' in p: return 'tests'
    if p.startswith('.github/') or p.startswith('scripts/') or p in ('package.json','package-lock.json','app/package.json','eslint.config.js') or p.startswith('eslint/') or p.endswith('playwright.config.ts') or p.endswith('vite.config.ts') or p.startswith('.claude/') or p=='wrangler.jsonc': return 'infra'
    if p.endswith('.css') or '/ui/ds/' in p or '/ui/icons/' in p or '/illustrations/' in p or '/ui/brand/' in p or p.startswith('app/public/'): return 'design'
    if p.endswith('.json') and '/i18n/' in p: return 'i18n'
    if p.startswith('app/src/') or p.startswith('packages/') or p.startswith('rules/') or p.startswith('supabase/functions/'): return 'code'
    return 'docs'   # docs/, takimlar/, sirket/, *.md, reference, replica
FIX=re.compile(r'\b(fix|fixes|fixed|hata-\d+|bug|regress\w*|broken|repair|restore[sd]?|wrong|flak\w*|revert|hotfix|düzelt\w*)\b',re.I)
TEST=re.compile(r'^(test|tests|e2e)\b|flak|ci\b|pin the clock|unpin|stabil',re.I)
DOCS=re.compile(r'\[docs only\]|^Record\b|^STATUS|^Queue|^docs\b|^Docs\b|^Autopilot|^Meeting|^Madde|^CLAUDE|^RUNBOOK|^Review\b|^Evaluation',re.I)
DESIGN=re.compile(r'^(Design|dv-|dt-|dl-|UX|Σήμερα \d|tp-)|\bdesign\b|visual|icon|typograph',re.I)
tot=collections.Counter(); lines=collections.Counter(); bl=collections.Counter(); cls_by={}
for c in commits:
    b=collections.Counter()
    for p,a,dl in c['f']: b[bucket(p)]+=a+dl
    s=re.sub(r'^\[[^\]]*\]\s*','',c['s'])
    n=sum(b.values())
    if DOCS.search(c['s']) or (n>0 and b['docs']==n): k='docs/records'
    elif re.search(r'\brevert\b',s,re.I): k='revert'
    elif FIX.search(s): k='fix'
    elif TEST.search(s) or (n>0 and (b['tests']+b['infra'])==n): k='tests/infra'
    elif b['sql']>0 and b['sql']>=b['code']: k='sql'
    elif DESIGN.search(s) or (n>0 and b['design']>=0.5*(n-b['docs']-b['tests'])) : k='design'
    else: k='feature'
    tot[k]+=1; lines[k]+=n; cls_by[c['h']]=k
    for kk,v in b.items(): bl[kk]+=v
json.dump({'cls':cls_by},open(S+'/cls.json','w'))
print('commits',len(commits))
for k in tot: print(f"{k:14s} PRs {tot[k]:4d}  lines(+/-) {lines[k]:7d}")
print('by path bucket (+/- lines):',dict(bl))
