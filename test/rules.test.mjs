// 資料庫規則測試：npm test（需要 Java，會自動開 Firestore 模擬器）
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

let env;
const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'arice-test', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } });
  await env.withSecurityRulesDisabled(async (c) => {
    const f = c.firestore();
    await f.doc('members/uA').set({ sid: 's01' });                 // 學生 s01
    await f.doc('members/uB').set({ sid: 's02' });                 // 學生 s02
    await f.doc('members/uP').set({ sid: 's02', role: 'parent' }); // s02 的家長
    await f.doc('isl_stu/s01').set({ m: {} });
    await f.doc('isl_stu/s02').set({ m: {} });
    await f.doc('isl_rank/s02').set({ days: { '20261126': 4 } });
    await f.doc('isl_pmsg/s02_1').set({ sid: 's02', from: 'p', text: 'hi' });
    await f.doc('login/a11501').set({ email: 'a11501.v1@stu.arice.app', sid: 's01' });
  });
});
after(() => env.cleanup());

test('家長只讀得到自己小孩', async () => {
  await assertSucceeds(db('uP').doc('isl_stu/s02').get());
  await assertFails(db('uP').doc('isl_stu/s01').get());
});

test('家長讀得到自己小孩的課輔班進度，讀不到別人的、也不能改', async () => {
  await assertSucceeds(db('uP').doc('pts/s02').get());
  await assertFails(db('uP').doc('pts_cfg/main').get()); // 裡面有全班名字和點數
  await assertFails(db('uP').doc('pts/s01').get());
  await assertFails(db('uP').doc('pts/s02').set({ d: { '20261207': 1 } }));
});

test('學生可以記自己的上線時間，不能幫同學記', async () => {
  await assertSucceeds(db('uA').doc('isl_seen/s01').set({ at: 1, app: 'island' }));
  await assertFails(db('uA').doc('isl_seen/s02').set({ at: 1, app: 'island' }));
});

test('學生只能寫自己的紀錄', async () => {
  await assertSucceeds(db('uA').doc('isl_stu/s01').set({ m: {}, _uid: 'uA' }));
  await assertFails(db('uA').doc('isl_stu/s02').set({ m: {}, _uid: 'uA' }));
});

test('學生只能讀公開排行榜和自己的詳細紀錄', async () => {
  await assertSucceeds(db('uA').doc('isl_rank/s02').get());
  await assertSucceeds(db('uA').doc('isl_stu/s01').get());
  await assertFails(db('uA').doc('isl_stu/s02').get());
  await assertFails(db('uA').doc('isl_log/s02_20261120').get());
});

test('學生照常讀得到勇者衝鋒和學習島設定', async () => {
  await assertSucceeds(db('uA').doc('brv_cfg/main').get());
  await assertSucceeds(db('uA').collection('kj_lb').get());
  await assertSucceeds(db('uA').doc('kj_battles/r1').get());
  await assertSucceeds(db('uA').doc('isl_cfg/notice').get());
  await assertSucceeds(db('uA').collection('isl_rank').get());
  await assertFails(db('uA').collection('isl_stu').get()); // 不能一次列出全班的詳細紀錄
});

test('學生不能在同學名下建立假紀錄', async () => {
  await assertFails(db('uA').doc('isl_log/s02_20261120').set({ a: [], _uid: 'uA' }));
  await assertSucceeds(db('uA').collection('kj_results').add({ n: 1, _uid: 'uA' })); // 遊戲成績照常可以新增
});

test('學生看不到家長留言', async () => {
  await assertFails(db('uA').doc('isl_pmsg/s02_1').get());
});

test('老師↔學生訊息：學生只看得到、只寫得了自己的', async () => {
  await env.withSecurityRulesDisabled((c) => c.firestore().doc('isl_chat/s02_1').set({ sid: 's02', f: 't', t: '加油', at: 1 }));
  await assertSucceeds(db('uA').doc('isl_chat/s01_5').set({ sid: 's01', f: 's', t: '好', at: 5, _uid: 'uA' }));
  await assertSucceeds(db('uA').collection('isl_chat').where('sid', '==', 's01').get());
  await assertFails(db('uA').collection('isl_chat').get());                 // 不能列出全班的訊息
  await assertFails(db('uA').doc('isl_chat/s02_1').get());
  await assertFails(db('uA').doc('isl_chat/s01_6').set({ sid: 's01', f: 't', t: '假老師', at: 6, _uid: 'uA' }));
  await assertFails(db('uA').doc('isl_chat/s02_7').set({ sid: 's02', f: 's', t: 'hi', at: 7, _uid: 'uA' }));
});

test('沒登入：能查單一帳號，不能列出全部', async () => {
  await assertSucceeds(db(null).doc('login/a11501').get());
  await assertFails(db(null).collection('login').get());
});

test('進度點數表：學生只讀得到自己的，不能改', async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await c.firestore().doc('pts/s01').set({ d: { '20261202': 1 } });
    await c.firestore().doc('pts/s02').set({ d: {} });
    await c.firestore().doc('pts_cfg/main').set({ ex: {} });
  });
  await assertSucceeds(db('uA').doc('pts/s01').get());
  await assertFails(db('uA').doc('pts/s02').get());
  await assertFails(db('uA').collection('pts').get());
  await assertSucceeds(db('uA').doc('pts_cfg/main').get());
  await assertFails(db('uA').doc('pts/s01').set({ d: { '20261203': 1 }, _uid: 'uA' }, { merge: true }));
  await assertFails(db('uA').doc('pts/s01').delete());
  await assertFails(db('uA').doc('pts_cfg/main').set({ ex: {}, _uid: 'uA' }));
  await assertFails(db('uP').doc('pts_cfg/main').set({ ex: {} }));
});

test('私訊隱私：文件 id 是自己的、內容 sid 是別人的也讀不到；不能改刪', async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await c.firestore().doc('isl_chat/s01_999').set({ sid: 's02', f: 's', t: '別人的私訊', at: 9 });
    await c.firestore().doc('isl_chat/s01_10').set({ sid: 's01', f: 's', t: '我的', at: 10 });
  });
  await assertFails(db('uA').doc('isl_chat/s01_999').get());
  await assertSucceeds(db('uA').doc('isl_chat/s01_10').get());
  await assertFails(db('uA').doc('isl_chat/s01_10').update({ t: '改掉' }));
  await assertFails(db('uA').doc('isl_chat/s01_10').delete());
});

test('全體聊天：大家看得到、只能用自己名義寫、不能改刪；老師全部看得到', async () => {
  const teacher = env.authenticatedContext('uT', { email: 'john03270414@gmail.com' }).firestore();
  await env.withSecurityRulesDisabled((c) => c.firestore().doc('isl_gchat/s02_1').set({ sid: 's02', name: '小二', f: 's', t: '大家好', at: 1 }));
  await assertSucceeds(db('uA').collection('isl_gchat').get());
  await assertSucceeds(db('uA').doc('isl_gchat/s01_2').set({ sid: 's01', name: '小一', f: 's', t: '嗨', at: 2 }));
  await assertFails(db('uA').doc('isl_gchat/s02_3').set({ sid: 's02', name: '小二', f: 's', t: '冒名', at: 3 }));
  await assertFails(db('uA').doc('isl_gchat/teacher_4').set({ sid: 'teacher', name: '老師', f: 't', t: '假老師', at: 4 }));
  await assertFails(db('uA').doc('isl_gchat/s02_1').update({ t: '改掉' }));
  await assertFails(db('uA').doc('isl_gchat/s02_1').delete());
  await assertSucceeds(teacher.collection('isl_chat').get());
  await assertSucceeds(teacher.doc('isl_chat/s02_20').set({ sid: 's02', f: 't', t: '老師回覆', at: 20 }));
  await assertSucceeds(teacher.doc('isl_gchat/teacher_21').set({ sid: 'teacher', name: '老師', f: 't', t: '公告', at: 21 }));
});

test('寒假遊戲空間：沒登入可以用名字玩，但不能開房、不能亂寫；學生帳號也不能開房', async () => {
  const ok = { t: 'zh1', sess: 1, name: '小明', sc: 0, ok: 0, n: 0, ans: {}, at: 1 };
  await assertSucceeds(db().doc('camp_players/zh1_abc123def').set(ok));
  await assertSucceeds(db().doc('camp_players/zh1_abc123def').set({ sc: 980, ans: { 0: { k: 1, ok: true, ms: 900 } } }, { merge: true }));
  await assertSucceeds(db().doc('camp_rooms/zh1').get());
  await assertFails(db().doc('camp_rooms/zh1').set({ st: 'end' }));
  await assertFails(db('uA').doc('camp_rooms/zh1').set({ st: 'end', _uid: 'uA' }));
  await assertFails(db().doc('camp_players/zh1_abc123def').set({ ...ok, name: '這個名字太長了太長了太長了' }));
  await assertFails(db().doc('camp_players/zh1_abc123def').set({ ...ok, sc: 999999 }));
  await assertFails(db().doc('camp_players/zh1_abc123def').set({ ...ok, evil: 1 }));
  await assertFails(db().doc('camp_players/zh2_abc123def').set(ok));        // 主題要跟文件 id 一致
  await assertFails(db().doc('camp_players/zh1_abc123def').delete());
  await assertFails(db().doc('camp_secret/x').set({ a: 1 }));               // 其他 camp_ 集合一律不行
  const T = env.authenticatedContext('uT', { email: 'john03270414@gmail.com' }).firestore();
  await assertSucceeds(T.doc('camp_rooms/zh1').set({ sess: 2, st: 'lobby' }));
  await assertSucceeds(T.doc('camp_players/zh1_abc123def').delete());
});
