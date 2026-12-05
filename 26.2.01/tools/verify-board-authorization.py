#!/usr/bin/env python3
"""Opt-in, destructive-to-test-record-only AR REST authorization probe.
Does not deploy policy. Always use an isolated disposable board in a sandbox.
No secrets or board JSON are printed. Stops at the first unexpected result.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
import getpass
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

class ProbeFailure(Exception):
    """The tested policy did not meet an assertion."""

class Inconclusive(Exception):
    """Transport, credentials, or test setup cannot establish a result."""

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

class Client:
    def __init__(self, base):
        self.base = base.rstrip('/')
        self.token = None
        self.opener = urllib.request.build_opener(NoRedirect())

    def request(self, method, path, body=None, content='application/json'):
        headers = {'Accept': 'application/json'}
        if body is not None:
            headers['Content-Type'] = content
        if self.token:
            headers['Authorization'] = 'AR-JWT ' + self.token
        req = urllib.request.Request(self.base + path, data=body, headers=headers, method=method)
        try:
            with self.opener.open(req, timeout=30) as resp:
                return resp.status, resp.read(4 * 1024 * 1024 + 1)
        except urllib.error.HTTPError as e:
            return e.code, e.read(65536)
        except (urllib.error.URLError, TimeoutError, OSError):
            raise Inconclusive('REST transport failed; inspect server and test record before retrying') from None

    def login(self, username, password):
        status, body = self.request('POST', '/api/jwt/login', urllib.parse.urlencode({'username': username, 'password': password}).encode(), 'application/x-www-form-urlencoded')
        if status != 200 or not body or len(body) > 16000:
            raise Inconclusive(f'Login did not return a token (HTTP {status})')
        self.token = body.decode('utf-8').strip()
        if not re.fullmatch(r'[A-Za-z0-9._~-]+', self.token):
            self.token = None
            raise Inconclusive('Unexpected login token format')

    def logout(self):
        if self.token:
            try:
                self.request('POST', '/api/jwt/logout')
            except Inconclusive:
                pass
            finally:
                self.token = None

    def get(self, path):
        status, body = self.request('GET', path)
        if status != 200:
            raise Inconclusive(f'Read was not successful (HTTP {status})')
        if len(body) > 4 * 1024 * 1024:
            raise Inconclusive('Read response too large')
        try:
            values = json.loads(body)['values']
            if not isinstance(values, dict):
                raise ValueError()
            return values
        except (ValueError, KeyError, TypeError):
            raise Inconclusive('Unexpected AR entry response') from None

    def update(self, path, changes):
        return self.request('PUT', path.split('?', 1)[0], json.dumps({'values': changes}, ensure_ascii=False).encode())


def codes(body):
    """Only numeric AR message codes; never print sensitive server message bodies."""
    try:
        messages = json.loads(body)
    except (ValueError, TypeError):
        return set()
    if not isinstance(messages, list):
        return set()
    return {str(m.get('messageNumber')) for m in messages if isinstance(m, dict) and str(m.get('messageNumber')).isdigit()}


def accepted_denial(status, body, expected_codes):
    # A generic HTTP 400 might simply be a malformed test payload. 401 is not
    # authorization evidence. The caller must independently verify a successful
    # write using the same API and a valid authenticated control account.
    return status == 403 or (status in (400, 409, 422) and bool(codes(body) & expected_codes))


def snapshot(client, path, fields):
    values = client.get(path)
    missing = set(fields.values()) - set(values)
    if missing:
        raise Inconclusive('Required field(s) not readable: ' + ', '.join(sorted(missing)))
    return {k: values[v] for k, v in fields.items()}


def config(state):
    try:
        obj = json.loads(state['json'])
        if not isinstance(obj, dict) or obj.get('schemaVersion') != 2 or obj.get('boardKey') != state['key'] or 'area:' + obj.get('areaKey', '') != state['scope'] or obj.get('name') != state['name']:
            raise ValueError()
        if not isinstance(obj.get('editorGroupKeys'), list) or not obj['editorGroupKeys'] or not all(isinstance(v, str) and v for v in obj['editorGroupKeys']):
            raise ValueError()
        if type(state['version']) is not int or not 1 <= state['version'] < 2147483645:
            raise ValueError()
        return obj
    except (ValueError, TypeError, KeyError):
        raise Inconclusive('Test record is not a valid shared schema-2 board with a readable integer version and editing groups') from None


def run(a, b, path, fields, key, group_b, denial_codes, conflict_codes, emit=print, concurrent=False):
    def read(client):
        return snapshot(client, path, fields)
    def update(client, delta):
        return client.update(path, {fields[k]: v for k, v in delta.items()})
    def verify(expected, after, label):
        if after != expected:
            raise ProbeFailure(label + ': persisted fields differ from expected; stop and inspect disposable board')
    def reject(client, delta, expected, label, expected_codes):
        verify(expected, read(a), label + ' precondition')
        status, body = update(client, delta)
        after = read(a)
        if 200 <= status < 300 or after != expected:
            raise ProbeFailure(f'{label}: unexpected write success or changed record (HTTP {status})')
        if not accepted_denial(status, body, expected_codes):
            raise Inconclusive(f'{label}: HTTP {status}, AR codes {sorted(codes(body))}; rejection is not proven')
        verify(expected, read(client), label + ' authenticated read after denial')
        emit('PASS ' + label + ' (persisted fields unchanged)')

    initial = read(a)
    if initial['key'] != key or not isinstance(initial['name'], str) or not initial['name'].startswith('YK-RC-AUTH ') or initial['enabled'] != 'Y':
        raise Inconclusive('Refusing to write: expected key, active board and name prefix YK-RC-AUTH are mandatory')
    old = config(initial)
    if group_b in old['editorGroupKeys']:
        raise Inconclusive('B group is already an editing group; invalid negative control')
    verify(initial, read(b), 'Shared read by B')
    emit('PASS shared read by both accounts')
    # Positive control: normal authorized update using the same fields as the UI.
    name = 'YK-RC-AUTH verified A'
    if name == initial['name']:
        name += ' again'
    new = {**old, 'name': name}
    delta = {'name': name, 'json': json.dumps(new, ensure_ascii=False, separators=(',', ':')), 'version': initial['version'] + 1}
    status, _ = update(a, delta)
    if status != 204:
        raise Inconclusive(f'Positive authorized write failed (HTTP {status}); do not interpret negative writes as policy proof')
    current = {**initial, **delta}
    verify(current, read(a), 'Authorized write')
    emit('PASS authorized update by A (persisted fields confirmed)')
    # B submits structurally valid settings and version, using its own current read.
    verify(current, read(b), 'B current read')
    bad_name = 'YK-RC-AUTH unauthorized B'
    denied = {**new, 'name': bad_name}
    reject(b, {'name': bad_name, 'json': json.dumps(denied, ensure_ascii=False, separators=(',', ':')), 'version': current['version'] + 1}, current, 'B edit', denial_codes)
    # Tampering with the proposed groups must not grant B access to the old row.
    denied = {**new, 'editorGroupKeys': [group_b]}
    reject(b, {'json': json.dumps(denied, ensure_ascii=False, separators=(',', ':')), 'version': current['version'] + 1}, current, 'B replaces editor groups', denial_codes)
    reject(b, {'enabled': 'N', 'version': current['version'] + 1}, current, 'B archive', denial_codes)
    # Direct isolated protected field updates, no version increment.
    reject(b, {'name': bad_name}, current, 'B direct Name update', denial_codes)
    reject(b, {'version': current['version'] + 1}, current, 'B direct Version update', denial_codes)
    reject(b, {'json': json.dumps({**new, 'description': 'unauthorized probe'}, ensure_ascii=False)}, current, 'B direct Board JSON update', denial_codes)
    reject(b, {'scope': 'area:YK-RC-AUTH-TAMPER'}, current, 'B direct scope update', denial_codes)
    reject(b, {'template': 'YK-RC-AUTH-TAMPER'}, current, 'B direct template update', denial_codes)
    reject(b, {'key': 'YK-RC-AUTH-TAMPER'}, current, 'B direct key update', denial_codes)
    # Authorized user must not be able to submit an empty group list.
    empty = {**new, 'editorGroupKeys': []}
    reject(a, {'json': json.dumps(empty, ensure_ascii=False, separators=(',', ':')), 'version': current['version'] + 1}, current, 'A removes all editing groups', denial_codes)
    # Stale version: the current version is already initial+1. A's old client
    # would send that same value. This does not test transaction atomicity.
    stale = {**old, 'name': 'YK-RC-AUTH stale A'}
    reject(a, {'name': stale['name'], 'json': json.dumps(stale, ensure_ascii=False, separators=(',', ':')), 'version': initial['version'] + 1}, current, 'A stale version', conflict_codes)
    if concurrent:
        # Two requests use the same expected version, with distinct valid names.
        # The barrier aligns client dispatch; the server must enforce the version
        # check inside its write transaction. Both successful responses are a fail.
        barrier = Barrier(2, timeout=10)
        candidates = []
        for suffix in ('one', 'two'):
            title = 'YK-RC-AUTH concurrent ' + suffix
            candidates.append({'name': title, 'json': json.dumps({**new, 'name': title}, ensure_ascii=False, separators=(',', ':')), 'version': current['version'] + 1})
        def attempt(delta):
            barrier.wait()
            return update(a, delta)
        verify(current, read(a), 'Concurrent write precondition')
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(attempt, delta) for delta in candidates]
            results = [f.result() for f in futures]
        wins = [i for i, (status, _) in enumerate(results) if status == 204]
        if len(wins) == 2:
            raise ProbeFailure('Concurrent writes: both same-version writes succeeded')
        if len(wins) != 1:
            raise Inconclusive('Concurrent writes: expected exactly one successful write')
        winner = wins[0]
        verify({**current, **candidates[winner]}, read(a), 'Concurrent write winner')
        status, body = results[1-winner]
        if 200 <= status < 300:
            raise ProbeFailure('Concurrent writes: unexpected second success')
        if status != 409 and not (status in (400,422) and bool(codes(body) & conflict_codes)):
            raise Inconclusive(f'Concurrent write conflict not proven (HTTP {status})')
        emit('PASS concurrent same-version requests (one winner, persisted fields confirmed)')
    emit('PASS selected AR REST write probes; not full production/RC sign-off')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', required=True, help='AR REST base URL, e.g. https://ars.example.test:8443')
    parser.add_argument('--form', required=True, help='Exact AR form exposed via REST; verify in your environment')
    parser.add_argument('--request-id', required=True, help='AR Request/Display ID (field 1), NOT IS GUID 379')
    parser.add_argument('--board-key', required=True)
    parser.add_argument('--user-a', required=True, help='Ordinary account with edit rights on the test board')
    parser.add_argument('--user-b', required=True, help='Ordinary reader without edit rights')
    parser.add_argument('--group-b', required=True, help='B own application group ID, not on the original board')
    parser.add_argument('--denial-code', action='append', default=[], help='Verified custom AR permission/validation error number; repeat if necessary')
    parser.add_argument('--conflict-code', action='append', default=[], help='Verified custom AR version conflict error number; repeat if necessary')
    parser.add_argument('--check-concurrent-writes', action='store_true', help='Also send two concurrent writes to the disposable record using the same authorized session')
    parser.add_argument('--allow-http-sandbox', action='store_true', help='Explicitly allow cleartext credentials in an isolated HTTP sandbox')
    parser.add_argument('--confirm-disposable-sandbox', action='store_true', help='Confirms this is a dedicated disposable test board; tests intentionally write to it')
    defaults = {'key':'Board Key', 'name':'Name', 'template':'Template Key', 'scope':'Dataset Record', 'json':'Board JSON', 'version':'Version', 'enabled':'Enabled'}
    for key, default in defaults.items():
        parser.add_argument('--field-' + key, default=default, help='Actual AR field name (default: '+default+')')
    args = parser.parse_args()
    url = urllib.parse.urlsplit(args.url)
    if url.scheme not in ('http','https') or not url.netloc or not url.hostname or url.username or url.password or url.path not in ('','/') or url.query or url.fragment:
        parser.error('URL must be the AR REST base URL without credentials, path or query')
    if url.scheme == 'http' and not args.allow_http_sandbox:
        parser.error('HTTP requires --allow-http-sandbox; use HTTPS in other environments')
    if not args.confirm_disposable_sandbox or args.user_a == args.user_b or not args.group_b.strip():
        parser.error('Separate ordinary accounts, B group and explicit disposable sandbox confirmation required')
    if not all(re.fullmatch(r'\d+', s) for s in args.denial_code + args.conflict_code):
        parser.error('Error codes must be numeric AR message numbers')
    fields = {k:getattr(args,'field_'+k) for k in defaults}
    if len(set(fields.values())) != len(fields) or any(not v or any(x in v for x in '(),') for v in fields.values()):
        parser.error('Each AR field name must be distinct and usable in a fields projection')
    path = '/api/arsys/v1/entry/' + urllib.parse.quote(args.form,safe='') + '/' + urllib.parse.quote(args.request_id,safe='') + '?' + urllib.parse.urlencode({'fields':'values('+','.join(fields.values())+')'})
    # Read a bounded projection; Client.update removes the projection from PUT.
    if not sys.stdin.isatty():
        parser.error('Interactive terminal required for password prompts')
    a,b = Client(args.url),Client(args.url)
    try:
        a.login(args.user_a, getpass.getpass('Password for account A: '))
        b.login(args.user_b, getpass.getpass('Password for account B: '))
        run(a,b,path,fields,args.board_key,args.group_b,set(args.denial_code),set(args.conflict_code), concurrent=args.check_concurrent_writes)
        return 0
    except ProbeFailure as e:
        print('FAIL: '+str(e),file=sys.stderr)
        return 1
    except Inconclusive as e:
        print('INCONCLUSIVE: '+str(e),file=sys.stderr)
        return 2
    except (KeyboardInterrupt, EOFError):
        print('Aborted; inspect disposable record before retrying',file=sys.stderr)
        return 2
    finally:
        a.logout(); b.logout()

if __name__ == '__main__':
    sys.exit(main())
