"""Offline tests of the opt-in AR REST probe; no network or real users."""
import importlib.util
import json
from pathlib import Path
import unittest
from threading import Lock
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('probe', ROOT/'tools/verify-board-authorization.py')
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)

FIELDS = {k:k for k in ('key','name','template','scope','json','version','enabled')}

def fixture():
    p = {'schemaVersion':2,'boardKey':'B-1','areaKey':'area','name':'YK-RC-AUTH disposable','editorGroupKeys':['A']}
    return {'key':p['boardKey'],'name':p['name'],'template':'CUSTOM','scope':'area:area','json':json.dumps(p),'version':1,'enabled':'Y'}

class FakeClient:
    def __init__(self, state, role, unsafe=False, generic=False, expire=False):
        self.state, self.role, self.unsafe, self.generic, self.expire = state, role, unsafe, generic, expire
        self.writes = 0
    def get(self, path):
        if self.expire and self.writes:
            raise probe.Inconclusive('Session no longer valid')
        return dict(self.state)
    def update(self, path, changes):
        self.writes += 1
        if self.role == 'B' and not self.unsafe:
            return (400, b'[]') if self.generic else (403,b'[]')
        if changes.get('version') != self.state['version']+1:
            return 409,b'[{"messageNumber":90002}]'
        if 'json' in changes and not json.loads(changes['json']).get('editorGroupKeys'):
            return 400,b'[{"messageNumber":90001}]'
        self.state.update(changes)
        return 204,b''

class ProbeTests(unittest.TestCase):
    def execute(self, state, **kwargs):
        a, b = FakeClient(state,'A'), FakeClient(state,'B',**kwargs)
        logs=[]
        probe.run(a,b,'/entry',FIELDS,'B-1','B',{'90001'},{'90002'},logs.append)
        return a,b,logs
    def test_policy_passes_selected_checks(self):
        state=fixture();a,b,logs=self.execute(state)
        self.assertEqual(state['version'],2)
        self.assertEqual(state['enabled'],'Y')
        self.assertEqual(a.writes,3)
        self.assertEqual(b.writes,9)
        self.assertIn('not full production/RC sign-off',logs[-1])
    def test_unprotected_write_is_failure(self):
        with self.assertRaises(probe.ProbeFailure):self.execute(fixture(),unsafe=True)
    def test_generic_bad_request_not_proof(self):
        with self.assertRaises(probe.Inconclusive):self.execute(fixture(),generic=True)
    def test_expired_reader_not_proof(self):
        with self.assertRaises(probe.Inconclusive):self.execute(fixture(),expire=True)
    def test_refuses_real_board_name_before_any_write(self):
        state=fixture();state['name']='Production board';before=dict(state)
        with self.assertRaises(probe.Inconclusive):self.execute(state)
        self.assertEqual(state,before)
    def test_bad_group_selection_refused(self):
        state=fixture();p=json.loads(state['json']);p['editorGroupKeys'].append('B');state['json']=json.dumps(p);before=dict(state)
        with self.assertRaises(probe.Inconclusive):self.execute(state)
        self.assertEqual(state,before)
    def test_401_and_unrecognized_400_are_not_denial_evidence(self):
        self.assertFalse(probe.accepted_denial(401,b'[]',set()))
        self.assertFalse(probe.accepted_denial(400,b'[{"messageNumber":90001}]',set()))
        self.assertTrue(probe.accepted_denial(400,b'[{"messageNumber":90001}]',{'90001'}))
    def test_concurrent_same_version_conflict(self):
        state=fixture();lock=Lock()
        class AtomicClient(FakeClient):
            def update(self,path,changes):
                with lock:return super().update(path,changes)
        a,b=AtomicClient(state,'A'),AtomicClient(state,'B')
        logs=[]
        probe.run(a,b,'/entry',FIELDS,'B-1','B',{'90001'},{'90002'},logs.append,concurrent=True)
        self.assertEqual(state['version'],3)
        self.assertTrue(any('PASS concurrent same-version' in x for x in logs))
    def test_concurrent_double_success_is_failure(self):
        state=fixture()
        class UnsafeConcurrent(FakeClient):
            def update(self,path,changes):
                if 'name' in changes and changes['name'].startswith('YK-RC-AUTH concurrent '):
                    self.state.update(changes);return 204,b''
                return super().update(path,changes)
        with self.assertRaises(probe.ProbeFailure):
            probe.run(UnsafeConcurrent(state,'A'),FakeClient(state,'B'),'/entry',FIELDS,'B-1','B',{'90001'},{'90002'},lambda _:None,concurrent=True)
    def test_http_request_shape(self):
        c=probe.Client('https://sandbox.invalid');calls=[]
        c.request=lambda *args: calls.append(args) or (204,b'')
        c.update('/entry?fields=values(Name)',{'Name':'Example'})
        self.assertEqual(calls[0][:2],('PUT','/entry'))
        self.assertEqual(json.loads(calls[0][2]),{'values':{'Name':'Example'}})

if __name__=='__main__':unittest.main(verbosity=2)
