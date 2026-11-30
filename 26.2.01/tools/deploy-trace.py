#!/usr/bin/env python3
"""Opt-in, fixed-target local HTTP relay for SDK deployments. Never logs request bodies.
Only use on an isolated HTTP sandbox. A proxy can affect host-dependent behavior.
"""
import argparse, http.client, http.server, os, re, subprocess, threading, datetime, sys
from pathlib import Path
from urllib.parse import urlsplit, quote, quote_plus

HOP={'connection','proxy-connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade','expect'}
MAX_REQUEST=256*1024*1024
MAX_ERROR=32*1024

def scrub(text, secret=''):
    if secret:
        for value in {secret,quote(secret,safe=''),quote_plus(secret)}:
            if value: text=text.replace(value,'[REDACTED]')
    text=re.sub(r'(?i)(\b(?:AR-JWT|Bearer|Basic)\s+)[^\s,;"<>]+',r'\1[REDACTED]',text)
    text=re.sub(r'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+','[REDACTED JWT]',text)
    text=re.sub(r'(?i)(["\']?(?:password|developerPassword|access_token|refresh_token|token|authorization|cookie|sessionId|apiKey|secret)["\']?\s*[:=]\s*)(?:"[^"\r\n]*"|\'[^\'\r\n]*\'|[^\s,;}&<>]+)',r'\1[REDACTED]',text)
    return text

def relay(target, logfile, secret=''):
    u=urlsplit(target)
    if u.scheme!='http' or not u.hostname or u.username or u.password or u.path not in ('','/') or u.query or u.fragment:
        raise ValueError('Trace requires a plain http://host[:port] sandbox URL without path or credentials')
    lock=threading.Lock()
    def log(s):
        with lock:
            with logfile.open('a',encoding='utf-8') as f:f.write(scrub(s,secret)+'\n')
    class Handler(http.server.BaseHTTPRequestHandler):
        protocol_version='HTTP/1.0'
        def log_message(self,*args): pass
        def body(self):
            if self.headers.get('Transfer-Encoding','').lower()=='chunked':
                out=bytearray()
                while True:
                    n=int(self.rfile.readline(256).split(b';')[0].strip(),16)
                    if n==0:
                        while self.rfile.readline(8192) not in (b'\r\n',b'\n',b''):pass
                        return bytes(out)
                    if n<0 or len(out)+n>MAX_REQUEST:raise ValueError('Request exceeds trace limit')
                    data=self.rfile.read(n)
                    if len(data)!=n or self.rfile.read(2)!=b'\r\n':raise ValueError('Invalid chunked request')
                    out.extend(data)
            n=int(self.headers.get('Content-Length','0'))
            if not 0<=n<=MAX_REQUEST:raise ValueError('Request exceeds trace limit')
            data=self.rfile.read(n)
            if len(data)!=n:raise ValueError('Truncated request')
            return data
        def forward(self):
            self.connection.settimeout(180)
            # Never use caller-supplied host or follow redirects.
            path=self.path; parsed=urlsplit(path)
            if not path.startswith('/') or path.startswith('//') or parsed.netloc or parsed.scheme:
                self.send_error(400,'Only origin-form request paths supported');return
            route=parsed.path
            con=None; started=False
            try:
                payload=self.body()
                blocked=HOP | {'host','content-length','accept-encoding'} | {x.strip().lower() for x in self.headers.get('Connection','').split(',')}
                hdr={k:v for k,v in self.headers.items() if k.lower() not in blocked}
                hdr['Host']=u.netloc;hdr['Accept-Encoding']='identity'
                if payload or self.headers.get('Content-Length') is not None or self.command in ('POST','PUT','PATCH'):hdr['Content-Length']=str(len(payload))
                con=http.client.HTTPConnection(u.hostname,u.port or 80,timeout=180)
                con.request(self.command,path,body=payload if payload else None,headers=hdr)
                res=con.getresponse()
                log(f'{datetime.datetime.now().isoformat(timespec="seconds")} {self.command} {route} -> HTTP {res.status}')
                self.send_response_only(res.status,res.reason);started=True
                blocked=HOP | {x.strip().lower() for x in res.getheader('Connection','').split(',')}
                for k,v in res.getheaders():
                    if k.lower() not in blocked:self.send_header(k,v)
                self.send_header('Connection','close');self.end_headers()
                sample=bytearray()
                content_type=res.getheader('Content-Type','').lower()
                # No auth/login error bodies, request headers, success bodies or query strings.
                capture=(res.status>=400 and not re.search(r'login|auth|token|session|logout',route,re.I) and ('json' in content_type or 'text' in content_type or 'xml' in content_type or not content_type) and res.getheader('Content-Encoding','identity').lower()=='identity')
                while True:
                    chunk=res.read(65536)
                    if not chunk:break
                    if capture and len(sample)<MAX_ERROR:sample.extend(chunk[:MAX_ERROR-len(sample)])
                    try:self.wfile.write(chunk)
                    except (BrokenPipeError,ConnectionResetError):break
                if capture and sample:log('  ERROR RESPONSE (max 32 KiB, best-effort redaction):\n'+sample.decode('utf-8','replace'))
            except Exception as exc:
                log(f'RELAY ERROR {self.command} {route}: {type(exc).__name__}: {exc}')
                if not started:
                    try:self.send_error(502,'Local diagnostic relay error')
                    except OSError:pass
            finally:
                if con:con.close()
                self.close_connection=True
        do_GET=do_POST=do_PUT=do_PATCH=do_DELETE=do_HEAD=do_OPTIONS=forward
    return http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--log',required=True,type=Path);parser.add_argument('command',nargs=argparse.REMAINDER);a=parser.parse_args()
    command=a.command[1:] if a.command and a.command[0]=='--' else a.command
    if not command:parser.error('Missing SDK command')
    target=os.environ['HELIX_URL']; secret=os.environ.get('HELIX_PASSWORD','')
    a.log.parent.mkdir(parents=True,exist_ok=True)
    fd=os.open(a.log,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600);os.close(fd)
    with relay(target,a.log,secret) as server:
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        env=os.environ.copy();env['HELIX_URL']=f'http://127.0.0.1:{server.server_port}'
        print(f'[YK] Diagnostic relay -> {target}; log: {a.log}',flush=True)
        try:return subprocess.call(command,env=env)
        finally:server.shutdown();thread.join()
if __name__=='__main__':sys.exit(main())
