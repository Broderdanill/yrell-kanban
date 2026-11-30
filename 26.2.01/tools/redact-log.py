#!/usr/bin/env python3
import os,sys
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location('trace',Path(__file__).with_name('deploy-trace.py'));module=module_from_spec(spec);spec.loader.exec_module(module)
secret=os.environ.get('HELIX_PASSWORD','')
for line in sys.stdin:
    print(module.scrub(line.rstrip('\n'),secret),flush=True)
