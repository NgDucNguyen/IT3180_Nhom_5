import sqlite3
import os
import sys
from pathlib import Path
out=Path(os.environ['TV7_UI_AUDIT_DIR'])
out.mkdir(parents=True,exist_ok=True)
target=out/'isolated-ui.db'
if sys.argv[1]=='prepare':
    assert not target.exists(), 'Preserve an existing run; use a separate output directory.'
    source=Path(os.environ['TV7_UI_REPO'])/'prisma/test.db'
    with sqlite3.connect('file:'+source.as_posix()+'?mode=ro',uri=True) as old:
        with sqlite3.connect(target) as new: old.backup(new)
else:
    assert target.resolve().is_relative_to(out.resolve()) and target.exists()
    with sqlite3.connect(target,timeout=10) as db:
        if sys.argv[1]=='fault': db.execute('ALTER TABLE exchange_offers RENAME TO tv7_fault_exchange_offers')
        elif sys.argv[1]=='restore': db.execute('ALTER TABLE tv7_fault_exchange_offers RENAME TO exchange_offers')
        else: raise ValueError('Unknown test mode')
print(sys.argv[1]+' OK (isolated UI test database only)')
