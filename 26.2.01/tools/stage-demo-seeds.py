#!/usr/bin/env python3
from pathlib import Path
import json, os, sys, shutil
ROOT=Path(__file__).resolve().parents[1]
def seed_mode():
    upgrade=os.environ.get('YK_UPGRADE','0'); seed=os.environ.get('YK_SEED_CASE_DEMO','0'); delta=os.environ.get('YK_SEED_CASE_DELTA','0')
    if any(v not in ('0','1') for v in (upgrade,seed,delta)) or seed=='1' and delta=='1' or delta=='1':raise ValueError('Invalid or conflicting seed mode')
    return 'fresh' if upgrade!='1' else 'full' if seed=='1' else 'none'
def omitted_seed(p):
    mode=seed_mode()
    if p.suffix not in ('.data','.options'):return False
    if mode=='fresh':return False
    return not (mode=='full' and p.stem in json.loads((ROOT/'app/demo/case/new-seed-records.json').read_text()))
if __name__=='__main__':
    dest=Path(sys.argv[1])/'db/record';mode=seed_mode()
    for p in dest.iterdir():
        if p.is_file() and omitted_seed(p):p.unlink()
