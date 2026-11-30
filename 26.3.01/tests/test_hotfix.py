import importlib.util, tempfile, threading, unittest, http.server, http.client, pathlib, subprocess, sys, hashlib, os
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('trace',ROOT/'tools/deploy-trace.py'); trace=importlib.util.module_from_spec(spec);spec.loader.exec_module(trace)
class Upstream(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_POST(self):
        payload=self.rfile.read(int(self.headers.get('Content-Length','0')))
        self.server.seen.append((self.path,payload,self.headers.get('Authorization'),self.headers.get('Host')))
        if self.path.startswith('/api/jwt/login'):
            body=b'success-token-not-for-log';self.send_response(200)
        else:
            body=b'{"message":"Scheduling failed", "password":"topsecret", "token":"abcdef"}';self.send_response(500)
        self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
class TestHotfix(unittest.TestCase):
    def test_redaction(self):
        s=trace.scrub('password=topsecret Bearer abc123 eyJabc.def.ghi "token":"secret-value"', 'topsecret');self.assertNotIn('topsecret',s);self.assertNotIn('abc123',s);self.assertNotIn('secret-value',s);self.assertNotIn('eyJabc.def.ghi',s)
    def test_trace(self):
        with tempfile.TemporaryDirectory() as t, http.server.ThreadingHTTPServer(('127.0.0.1',0),Upstream) as upstream:
            upstream.seen=[];target=f'http://127.0.0.1:{upstream.server_port}';p=pathlib.Path(t)/'trace.log';p.touch();ut=threading.Thread(target=upstream.serve_forever,daemon=True);ut.start()
            try:
                with trace.relay(target,p,'topsecret') as server:
                    th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
                    try:
                        c=http.client.HTTPConnection('127.0.0.1',server.server_port);c.request('POST','/api/jwt/login',body=b'topsecret');r=c.getresponse();self.assertEqual(r.status,200);self.assertEqual(r.read(),b'success-token-not-for-log');c.close()
                        c=http.client.HTTPConnection('127.0.0.1',server.server_port);c.request('POST','/api/rx/deploy?secret=private-query',body=b'zip-test-payload',headers={'Authorization':'AR-JWT test-token'});r=c.getresponse();self.assertEqual(r.status,500);self.assertIn(b'Scheduling failed',r.read());c.close()
                    finally:server.shutdown();th.join()
                s=p.read_text();self.assertIn('Scheduling failed',s);self.assertIn('HTTP 500',s)
                for secret in ['topsecret','abcdef','test-token','zip-test-payload','success-token-not-for-log','private-query']:self.assertNotIn(secret,s)
                self.assertEqual(upstream.seen[1][1],b'zip-test-payload');self.assertEqual(upstream.seen[1][2],'AR-JWT test-token');self.assertEqual(upstream.seen[1][3],f'127.0.0.1:{upstream.server_port}')
            finally:upstream.shutdown();ut.join()
    def test_trace_rejects_https(self):
        with self.assertRaises(ValueError):trace.relay('https://example.com',pathlib.Path('/tmp/not-created'))
    def test_install_preserve_builds_and_git_without_git_binary(self):
        with tempfile.TemporaryDirectory() as t:
            base=pathlib.Path(t);src=base/'source';dst=base/'target';src.mkdir();dst.mkdir();(src/'new').write_text('new');(src/'SHA256SUMS').write_text(hashlib.sha256(b'new').hexdigest()+'  new\n');(dst/'old').write_text('old');(dst/'.git').mkdir();(dst/'.git'/'marker').write_text('untouched');(dst/'.sdk-build').mkdir();(dst/'.sdk-build'/'marker').write_text('built');(dst/'release').mkdir();(dst/'release'/'marker').write_text('zip')
            subprocess.run([sys.executable,str(ROOT/'tools/install.py'),str(src),str(dst),'--keep-builds'],env={'PATH':''},check=True,capture_output=True)
            self.assertEqual((dst/'.git'/'marker').read_text(),'untouched');self.assertEqual((dst/'.sdk-build'/'marker').read_text(),'built');self.assertEqual((dst/'release'/'marker').read_text(),'zip');self.assertEqual((dst/'new').read_text(),'new');self.assertFalse((dst/'old').exists());self.assertEqual(next(base.glob('target-before-*')) .joinpath('old').read_text(),'old')
    def test_sync_release_missing(self):
        with tempfile.TemporaryDirectory() as t:
            src=pathlib.Path(t)/'target.zip';dst=pathlib.Path(t)/'release'/'package.zip';src.write_bytes(b'new')
            subprocess.run([sys.executable,str(ROOT/'tools/sync-release.py'),str(src),str(dst)],check=True,capture_output=True)
            self.assertEqual(dst.read_bytes(),b'new');self.assertEqual(list(dst.parent.glob('*.bak-*')),[])
    def test_sync_release_different_then_identical(self):
        with tempfile.TemporaryDirectory() as t:
            src=pathlib.Path(t)/'target.zip';dst=pathlib.Path(t)/'release.zip';src.write_bytes(b'new');dst.write_bytes(b'old')
            cmd=[sys.executable,str(ROOT/'tools/sync-release.py'),str(src),str(dst)]
            subprocess.run(cmd,check=True,capture_output=True)
            self.assertEqual(dst.read_bytes(),b'new');self.assertEqual(src.read_bytes(),b'new');self.assertEqual([p.read_bytes() for p in dst.parent.glob('*.bak-*')],[b'old'])
            subprocess.run(cmd,check=True,capture_output=True)
            self.assertEqual(len(list(dst.parent.glob('*.bak-*'))),1)
    def test_help_no_environment_or_network_needed(self):
        r=subprocess.run(['bash',str(ROOT/'tools/deploy.sh'),'--help'],capture_output=True,text=True,check=True);self.assertIn('--trace',r.stdout);self.assertIn('--built',r.stdout)
    def test_existing_built_rejected(self):
        r=subprocess.run(['bash',str(ROOT/'tools/deploy.sh'),'--existing','--built'],capture_output=True,text=True);self.assertNotEqual(r.returncode,0);self.assertIn('--built not allowed',r.stderr)
if __name__=='__main__':unittest.main(verbosity=2)
