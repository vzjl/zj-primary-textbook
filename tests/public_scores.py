"""Read public exam references directly from the lessons students see."""
from pathlib import Path
import re
from subprocess import check_output
import json

script = """
import {units} from './src/units.ts'
import {foundations} from './src/foundations.ts'
console.log(JSON.stringify([...Object.values(units),...Object.values(foundations)]))
"""
papers, by_id, parents = set(), {}, {}
for lesson in json.loads(check_output(['node','--input-type=module','-e',script], cwd=Path(__file__).resolve().parents[1])):
    exam = lesson['exam']
    match = re.match(r'(202[456]) 第 (\d+) 题(.*)',exam)
    if not match:
        continue
    year, number, detail = match.groups()
    key = year+'-'+number
    papers.add(key)
    total = re.search(r'整题 (\d+) 分',detail)
    if total:
        score = int(total[1])
        assert parents.setdefault(key,{'score':score})['score']==score, exam
    part = re.fullmatch(r'(?:第 (\d+) 问|（(\d+)）)([①②]?) · (\d+) 分',detail)
    if part:
        suffix = {'①':'i','②':'ii','':''}[part[3]]
        item = key+'.'+(part[1] or part[2])+suffix
        pts = int(part[4])
        assert by_id.setdefault(item,{'points':pts})['points']==pts, exam

