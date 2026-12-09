import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app } from '../server.js';
test('HTTP routes, validation and static entry points', async t => {
  const server = app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (path, body, type='application/json') => fetch(base+path,{method:'POST',headers:{'Content-Type':type},body});
  assert.match(await (await fetch(base)).text(), /Attendance calculator/);
  assert.equal((await (await fetch(base+'/health')).json()).status,'ok');
  assert.equal((await (await fetch(base+'/api/info')).json()).version,'1.0.0');
  for (const path of ['/js/attendance.js','/css/style.css','/js/app.js']) assert.equal((await fetch(base+path)).status,200);
  const input = {conducted:4,attended:3,futureAttended:0,futureMissed:1};
  for (const [route,percent] of [['calculate',75],['simulate',60]]) {
    const path = '/api/'+route;
    assert.equal((await (await post(path,JSON.stringify(input))).json()).percent,percent);
    assert.equal((await post(path,'{}')).status,400);
    assert.equal((await post(path,'{')).status,400);
    assert.equal((await post(path,'hi','text/plain')).status,415);
  }
});
