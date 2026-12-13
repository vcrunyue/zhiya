// Node 24. Use SQLite's online backup API so an active WAL is included.
import { DatabaseSync, backup } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, openSync, closeSync, existsSync, renameSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'

const dataDir = resolve(process.env.ZHIYA_DIR || 'data')
const backupDir = resolve(process.env.ZHIYA_BACKUP_DIR || 'backups')
const live = join(dataDir, 'home.db')

function check(file) {
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    const result = db.prepare('PRAGMA integrity_check').all()
    assert.equal(result.length, 1, '备份中发现数据页错误')
    assert.equal(result[0].integrity_check, 'ok', '备份未通过完整性检查')
    const body = JSON.parse(db.prepare('SELECT body FROM family WHERE id = 1').get()?.body)
    assert.ok(Array.isArray(body.lessons) && Array.isArray(body.questions), '没有可读取的课程或题库')
    for (const role of ['child', 'admin']) {
      assert.ok(db.prepare('SELECT id FROM users WHERE role = ?').get(role), '缺少必要账号')
    }
    return {
      lessons: body.lessons.length,
      questions: body.questions.length,
      files: db.prepare('SELECT count(*) AS n FROM media').get().n
    }
  } finally {
    db.close()
  }
}

async function copy(source, target) {
  const db = new DatabaseSync(source, {readOnly:true})
  try {
    closeSync(openSync(target, 'wx', 0o600))
    await backup(db, target, {rate: 256})
  } finally {
    db.close()
  }
  // Do not carry live sessions into a restored instance. Switch to a
  // single-file journal for transport. The app re-enables WAL on startup.
  const snapshot = new DatabaseSync(target)
  try {
    const journal = snapshot.prepare('PRAGMA journal_mode = DELETE').get()
    assert.equal(journal.journal_mode, 'delete')
    snapshot.exec('DELETE FROM sessions;')
  } finally {
    snapshot.close()
  }
  check(target)
}

async function create(source = live, out = backupDir) {
  if (!existsSync(source)) throw Error('没有找到 home.db，请先初始化应用')
  mkdirSync(out, {recursive:true, mode:0o700})
  const name = 'zhiya-' + new Date().toISOString().replaceAll(':','-') + '-' + randomUUID() + '.db'
  const file = join(out, name)
  await copy(source, file + '.part')
  renameSync(file + '.part', file)
  return file
}

async function restore(file, dir) {
  check(file)
  // Never replace an existing home.db or reuse old WAL files.
  if (['home.db', 'home.db-shm', 'home.db-wal', 'home.db-journal'].some(f => existsSync(join(dir,f)))) {
    throw Error('目标含旧数据库，请为恢复操作选择空目录或新卷')
  }
  mkdirSync(dir, {recursive:true, mode:0o700})
  await copy(file, join(dir,'home.db'))
}

async function drill() {
  const tmp = mkdtempSync(join(tmpdir(),'zhiya-check-'))
  try {
    const env = {...process.env, ZHIYA_DIR: join(tmp,'source')}
    delete env.VERCEL
    execFileSync(process.execPath,[fileURLToPath(new URL('./init.mjs',import.meta.url))],{env})
    const source = join(env.ZHIYA_DIR,'home.db')
    const db = new DatabaseSync(source)
    let file
    try {
      db.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; INSERT INTO media VALUES('drill', 'audio/webm', X'0A01');")
      db.exec("INSERT INTO sessions VALUES('stub','stub',1)")
      file = await create(source, join(tmp,'snapshots'))
      assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 1)
    } finally { db.close() }
    const dest = join(tmp,'test')
    await restore(file,dest)
    await assert.rejects(restore(file,dest), /旧数据库/)
    const result = join(dest,'home.db')
    assert.deepEqual(check(source),check(result))
    const test = new DatabaseSync(result, {readOnly:true})
    try {
      assert.equal(test.prepare('SELECT count(*) AS n FROM sessions').get().n, 0)
      assert.equal(test.prepare("SELECT hex(body) AS bytes FROM media WHERE id='drill'").get().bytes, '0A01')
    } finally { test.close() }
    console.log('恢复演练通过',check(result))
  } finally {
    rmSync(tmp, {recursive:true,force:true})
  }
}

async function daily() {
  // Verify recent snapshots at startup and resume after missed runs.
  const { readdirSync, statSync } = await import('node:fs')
  let last = 0
  if (existsSync(backupDir)) {
    const name = readdirSync(backupDir).filter(f=>/^zhiya-.*\.db$/.test(f)).sort().pop()
    if (name) {
      const latest = join(backupDir,name)
      try { check(latest); last = statSync(latest).mtimeMs }
      catch { console.error('最新备份未通过检查，将重新创建') }
    }
  }
  for (;;) {
    if (Date.now() - last >= 86400000 || Date.now() < last) {
      try { console.log('备份完成', await create()); last = Date.now() }
      catch(e) { console.error('备份失败，十分钟后重试',e.message) }
    }
    await sleep(600000)
  }
}

const [action='create',input,destination] = process.argv.slice(2)
if (action==='create') console.log(await create())
else if (action==='daily') await daily()
else if (action==='drill') await drill()
else if (action==='verify' && input) console.log('验证通过',check(resolve(input)))
else if (action==='restore' && input && destination) {
  await restore(resolve(input), resolve(destination))
  console.log('恢复完成', check(join(resolve(destination),'home.db')))
} else throw Error('用法：node scripts/backup.mjs create | daily | drill | verify 文件 | restore 文件 空目录')
