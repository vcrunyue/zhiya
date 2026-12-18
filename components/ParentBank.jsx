'use client'
import Select from './Select'
import { useState } from 'react'
import { Plus, Copy, Eye, FileUp, FileDown, Pencil, History, Trash2, ArchiveRestore } from 'lucide-react'
import { useCatalog, Box, Modal, Tabs, Pages, Field, LessonOptions, Preview } from './ParentCommon'
import { normalize, issue, analyze, types, subjects, optionTypes, multiBlank, manual, states } from './ParentTools.mjs'
import { exportBank, readBank } from './ParentExcel.mjs'
import { upload } from './common'

export function QuestionForm({db,source,close,save,paper=false}){
  const [raw,set]=useState({...source,parts:source.parts?.join('|')||'',options:source.options?.join('|')||'',hints:source.hints?.join('|')||''})
  const [prev,toggle]=useState(false)
  const [loading,busy]=useState(false)
  const [error,warn]=useState('')
  const bind=k=>({value:raw[k]??'',onChange:e=>{set({...raw,[k]:e.target.value});warn('')}})
  const q=normalize(raw),type=q.type
  const problem=issue(q,db.lessons)
  const submit=async()=>{
    if(problem)return warn(problem)
    if(!paper&&db.questions.some(x=>x.id!==raw.id&&x.lessonId===q.lessonId&&x.prompt.trim()===q.prompt&&String(x.parts)===String(q.parts)&&x.status!=='archived'&&q.status!=='archived')) return warn('同一课时已经有这道题，请修改题干')
    busy(true)
    try{await save([{...q,id:raw.id,version:raw.version}])}catch(e){warn(e.message)}finally{busy(false)}
  }
  const media=async(k,file)=>{
    if(!file)return
    busy(true);warn('')
    try{
      const url=await upload(file)
      set(r=>({...r,[k]:url}))
    }catch(e){warn(e.message)}finally{busy(false)}
  }
  const helper={
    multipart:'各小问答案按顺序用 | 分隔',multiple:'多项答案按选项原文用 | 分隔',single:'填写一个选项原文',judge:'选择判断结果',
    match:'按左列选项顺序填右列文字，用 | 分隔',sort:'填写排序后的选项，用 | 分隔'
  }
  return <Modal title={raw.id?'编辑题目':'新增题目'} close={close}>
    <Tabs items={{edit:'编辑',preview:'预览'}} value={prev?'preview':'edit'} onChange={k=>toggle(k==='preview')}/>
    {prev?<Preview q={q}/>:<>
      <Field title="课时 / 知识点"><Select {...bind('lessonId')}><LessonOptions lessons={db.lessons}/></Select></Field>
      <div className="p-trio">
        <Field title="题型"><Select {...bind('type')}>{Object.entries(types).map(([v,t])=><option value={v} key={v}>{t}</option>)}</Select></Field>
        <Field title="难度"><Select {...bind('level')}>{[1,2,3,4,5].map(n=><option value={n} key={n}>{n} 星 · {db.rules.stars[n-1]} 分</option>)}</Select></Field>
        <Field title="预计分钟"><input type="number" min="1" max="120" {...bind('minutes')}/></Field>
      </div>
      <Field title={'题干 · 用 $...$ 插入数学公式'+(multiBlank.includes(type)?'，每个空写 ___':'')}><textarea rows={3} {...bind('prompt')}/></Field>
      {type==='multipart'&&<Field title="小问（用 | 分隔，至少两问）"><textarea {...bind('parts')}/></Field>}
      {source.dynamic&&<small>编辑保存后将固定为当前参数。</small>}
      {raw.diagram&&<button onClick={()=>set({...raw,diagram:null})}>移除图示</button>}
      {optionTypes.includes(type)&&<Field title={type==='match'?'左列选项，用 | 分隔':'选项请用 | 分隔'}><textarea {...bind('options')}/></Field>}
      <Field title={manual.includes(type)?'评分要点 · 交管理员批改':helper[type]||'正确答案'+(multiBlank.includes(type)?'，按顺序用 | 分隔':'')}>
        {type==='judge'?<Select {...bind('answer')}><option value="">请选择</option><option>正确</option><option>错误</option></Select>:<input {...bind('answer')}/>}
      </Field>
      {(!optionTypes.includes(type)&&!manual.includes(type)&&type!=='judge')&&<label className="p-row">
        <input type="checkbox" checked={!!raw.strict} onChange={e=>set({...raw,strict:e.target.checked})}/>严格匹配答案形式和大小写
      </label>}
      <Field title="提示 · 分级提示请用 | 分隔"><textarea rows={2} {...bind('hints')}/></Field>
      <Field title="解析"><textarea rows={3} {...bind('explanation')}/></Field>
      <Field title="美式朗读文本（选填）"><input {...bind('speak')}/></Field>
      <details open={!!(raw.image||raw.audio)}><summary>图片与音频</summary>
        <div className="p-stack">{['image','audio'].map((k,i)=><div className="p-stack p-tight" key={k}>
          <Field title={(i?'音频':'图片')+'地址或上传文件（单个不超过 8 MB）'}><input placeholder="https://…" {...bind(k)}/></Field>
          <input type="file" disabled={loading} accept={i?'audio/*':'image/png,image/webp,image/jpeg,image/gif'} onChange={e=>media(k,e.target.files[0])}/>
        </div>)}</div>
      </details>
    </>}
    <div className="p-stack p-tight p-sticky">
      {(error||prev&&problem)&&<p role="alert" className="p-bad">{error||problem}</p>}
      <div className="p-row p-split">
        {!paper&&<Select aria-label="发布状态" {...bind('status')}>{Object.entries(states).map(([v,t])=><option key={v} value={v}>{t}</option>)}</Select>}
        <button className="p-main" disabled={loading} onClick={submit}>{loading?'处理中…':'保存题目'}</button>
      </div>
    </div>
  </Modal>
}

function Batch({db,qs,close,save}){
  const [status,setStatus]=useState(''),[level,setLevel]=useState(''),[lessonId,setLesson]=useState('')
  const [error,warn]=useState('')
  return <Modal title={'批量修改 · '+qs.length+' 题'} close={close}>
    <Field title="发布状态"><Select value={status} onChange={e=>setStatus(e.target.value)}>
      <option value="">保持原状态</option>{Object.entries(states).map(([v,t])=><option key={v} value={v}>{t}</option>)}
    </Select></Field>
    <Field title="难度"><Select value={level} onChange={e=>setLevel(e.target.value)}>
      <option value="">保持原难度</option>{[1,2,3,4,5].map(i=><option value={i} key={i}>{i} 星</option>)}
    </Select></Field>
    <Field title="知识点"><Select value={lessonId} onChange={e=>setLesson(e.target.value)}>
      <option value="">保持原课时</option><LessonOptions lessons={db.lessons}/>
    </Select></Field>
    {error&&<p className="p-bad">{error}</p>}
    <button className="p-main" disabled={!status&&!level&&!lessonId} onClick={()=>save(qs.map(q=>({...q,status:status||q.status,level:+level||q.level,lessonId:lessonId||q.lessonId}))).catch(e=>warn(e.message))}>确认修改</button>
  </Modal>
}

function Importer({db,close,save}){
  const [error,warn]=useState(''),[parsed,set]=useState([]),[loading,busy]=useState(false)
  const valid=parsed.filter(x=>!x.problem)
  const importFile=async file=>{
    if(!file)return
    busy(true);set([]);warn('')
    try{
      const rows=await readBank(file)
      if(!rows.length)throw Error('文件内没有题目')
      set(analyze(rows,db))
    }catch(e){warn(e.message)}finally{busy(false)}
  }
  return <Modal title="导入题库" close={close}>
    <p>上传 Excel 表格或 JSON 数组。仅新增题目，重复及异常行会跳过。</p>
    <button onClick={()=>exportBank(db,[]).catch(e=>warn(e.message))}><FileDown size={16}/>下载 Excel 模板与课时目录</button>
    <input aria-label="选择题库文件" type="file" accept=".json,.xlsx" disabled={loading} onChange={e=>importFile(e.target.files[0])}/>
    {loading&&<p>正在处理…</p>}
    {error&&<p className="p-bad">{error}</p>}
    {!!parsed.length&&<>
      <h4>可导入 {valid.length} 题 · 将跳过 {parsed.length-valid.length} 行</h4>
      <Pages account={db.user.id} scope="import" unit="题" rows={[...parsed].sort((a,b)=>Number(!!b.problem)-Number(!!a.problem))}>{r=><div key={r.line} className="p-item">
        <small>第 {r.line} 行 · {states[r.q?.status]}</small>
        <div>{r.q?.prompt}</div>
        {r.problem?<span className="p-bad">{r.problem}</span>:<details><summary>查看题目</summary><Preview q={r.q}/></details>}
      </div>}</Pages>
      <button className="p-main" disabled={!valid.length||loading} onClick={()=>{busy(true);save(valid.map(x=>x.q)).catch(e=>warn(e.message)).finally(()=>busy(false))}}>确认导入 {valid.length} 题</button>
    </>}
  </Modal>
}

function Lessons({db,act}){
  const [editing,set]=useState(null),[term,search]=useState(''),[error,warn]=useState('')
  const bind=k=>({value:editing[k]??'',onChange:e=>set({...editing,[k]:e.target.value})})
  const save=async e=>{
    e.preventDefault()
    try{
      await act('saveLesson',{lesson:{...editing,page:+editing.page||null}})
      set(null)
    }catch(ex){warn(ex.message)}
  }
  const [filter,select]=useState('math')
  return <Box title="课程与知识点" action={<button className="p-main" onClick={()=>{set({subject:filter});warn('')}}><Plus size={16}/>新增课时</button>}>
    <div className="p-row p-split"><Tabs items={subjects} value={filter} onChange={select}/><input className="course-search" aria-label="搜索课程" type="search" placeholder="查找课程" value={term} onChange={e=>search(e.target.value)}/></div>
    <Pages account={db.user.id} scope="courses" key={term+filter} rows={db.lessons.filter(l=>l.subject===filter&&(l.title+l.unit).includes(term.trim()))}>{l=>
      <div key={l.id} className="p-row p-split p-item">
        <div className="p-grow"><h4>{l.title} {l.hidden&&<span className="p-tag">已隐藏</span>}</h4>
          <small>{l.unit} {l.page?' · 第 '+l.page+' 页':''} · {db.questions.filter(q=>q.lessonId===l.id&&q.status==='published').length} 题</small>
        </div>
        <button onClick={()=>{set(l);warn('')}}>编辑课时</button>
      </div>
    }</Pages>
    {editing&&<Modal title={editing.id?'编辑课时':'新增课时'} close={()=>set(null)}>
      <form className="p-stack" onSubmit={save}>
        <div className="p-duo">
          <Field title="学科"><Select {...bind('subject')} disabled={!!editing.id}><option value="math">数学</option><option value="english">英语</option></Select></Field>
          <Field title="教材页码"><input type="number" min="1" placeholder="选填" {...bind('page')}/></Field>
        </div>
        <Field title="单元"><input required list="unitTitles" {...bind('unit')}/></Field>
        <datalist id="unitTitles">{[...new Set(db.lessons.filter(l=>l.subject===editing.subject).map(l=>l.unit))].map(u=><option value={u} key={u}/>)}</datalist>
        <Field title="课时标题"><input required {...bind('title')}/></Field>
        {Object.entries({note:'知识讲解',example:'例题示范',pitfall:'易错点'}).map(([k,t])=><Field title={t} key={k}><textarea required {...bind(k)}/></Field>)}
        <label className="p-row"><input type="checkbox" checked={!!editing.hidden} onChange={e=>set({...editing,hidden:e.target.checked})}/>在学习端隐藏本课</label>
        {error&&<p className="p-bad">{error}</p>}
        <button className="p-main">保存课时</button>
      </form>
    </Modal>}
  </Box>
}

export default function ParentBank({state:db,act,tab,setTab}){
  const page=tab||'questions',go=setTab
  const [modal,show]=useState(null)
  const cat=useCatalog(db)
  const qs=cat.ids.length?db.questions.filter(q=>cat.ids.includes(q.id)):cat.visible
  const [message,say]=useState('')
  const close=()=>show(null)
  const save=async questions=>{
    await act('saveQuestions',{questions})
    say('已保存 '+questions.length+' 道题')
    cat.clear();close()
  }
  const shared={db,close,save}
  const q=modal?.q
  const first=cat.f.l||db.lessons.find(l=>(!cat.f.s||l.subject===cat.f.s)&&(!cat.f.u||l.unit===cat.f.u))?.id
  return <div className="p-stack">
    <Tabs items={{questions:'题库',lessons:'课程管理'}} value={page} onChange={go}/>
    {page==='lessons'?<Lessons db={db} act={act}/>:<Box title="全部题目" action={<div className="p-row bank-add">
      <button onClick={()=>show({type:'upload'})}><FileUp size={17}/>批量导入</button>
      <button className="p-main" onClick={()=>show({type:'form',q:{lessonId:first,type:'single',level:1,minutes:1,status:'draft'}})}><Plus size={17}/>新增题目</button>
    </div>}>
      {cat.fields}
      <div className="p-row p-split bank-toolbar">{cat.toolbar}
        <div className="p-row">
          {!!cat.ids.length&&<button onClick={()=>show({type:'batch'})}>批量修改</button>}
          <button disabled={!qs.length} onClick={()=>exportBank(db,qs,'xlsx').catch(e=>say(e.message))}><FileDown size={16}/>导出 Excel</button>
          <button disabled={!qs.length} onClick={()=>exportBank(db,qs,'json').catch(e=>say(e.message))}>导出 JSON</button>
        </div>
      </div>
      {message&&<div role="status" className="p-sub p-row p-split">{message}<button onClick={()=>say('')}>知道了</button></div>}
      <Pages account={db.user.id} scope="bank" unit="题" rows={cat.visible.slice().reverse()} key={cat.key} empty="没有匹配的题目">{item=><div className="p-item p-row p-split bank-entry" key={item.id}>
        {cat.row(item)}
        <div className="p-row bank-actions">
          {[['preview','预览',Eye],['form','编辑',Pencil],['copy','复制',Copy],['history','历史版本',History]].map(([k,title,Icon])=>
            <button key={k} title={title} aria-label={title} onClick={()=>show(k==='copy'?{type:'form',q:{...item,id:undefined,version:undefined,status:'draft'}}:{type:k,q:item})}><Icon size={16}/></button>)}
          {item.status==='archived'?<button title="恢复为草稿" onClick={()=>save([{...item,status:'draft'}]).catch(e=>say(e.message))}><ArchiveRestore size={16}/>恢复</button>:
          <button aria-label="移到回收站" title="移到回收站" onClick={()=>{if(confirm('将题目移到回收站？已有答题记录会保留。'))save([{...item,status:'archived'}]).catch(e=>say(e.message))}}><Trash2 size={16}/></button>}
        </div>
      </div>}</Pages>
      {modal?.type==='preview'&&<Modal title={'预览 · '+q.id} close={close}><Preview q={q}/></Modal>}
      {modal?.type==='history'&&<Modal title="历史版本" close={close}>
        <Pages account={db.user.id} scope="versions" rows={db.versions.filter(x=>x.id===q.id)} empty="这是这个题目的首个版本">{v=>
          <details className="p-item" key={v.version}><summary>版本 {v.version} · {v.prompt}</summary><Preview q={v}/>
            <button onClick={()=>show({type:'form',q:{...v,version:q.version}})}>以此版本编辑</button>
          </details>}</Pages>
      </Modal>}
      {modal?.type==='form'&&<QuestionForm {...shared} source={q}/>}
      {modal?.type==='batch'&&<Batch {...shared} qs={qs}/>}
      {modal?.type==='upload'&&<Importer {...shared}/>}
    </Box>}
  </div>
}

