"""檢查 content/days/*.yml 是否完整：python3 scripts/validate_content.py"""
import glob, re, sys
import yaml

HIRAGANA = re.compile(r'^[\u3041-\u309fー]+$')
errors = []
files = sorted(glob.glob('content/days/day-*.yml'))
if len(files) != 30:
    errors.append(f'應該有 30 個檔案，目前 {len(files)} 個')
for f in files:
    d = yaml.safe_load(open(f, encoding='utf-8')) or {}
    n = int(re.search(r'day-(\d+)', f).group(1))
    if d.get('day') != n:
        errors.append(f'{f}: day 應為 {n}')
    for k in ('week', 'title', 'sentences'):
        if not d.get(k):
            errors.append(f'{f}: 缺少 {k}')
    for i, s in enumerate(d.get('sentences') or [], 1):
        for k in ('ja', 'reading', 'zh'):
            if not s.get(k):
                errors.append(f'{f} 第 {i} 句: 缺少 {k}')
        r = s.get('reading') or ''
        if r and not HIRAGANA.match(r):
            errors.append(f'{f} 第 {i} 句: reading 只能是平假名（不含標點空白）：{r}')
        if s.get('register', 'green') not in ('green', 'yellow', 'red'):
            errors.append(f'{f} 第 {i} 句: register 只能是 green / yellow / red')
print('\n'.join(errors) or '內容檢查通過')
sys.exit(1 if errors else 0)
