'use strict';
const $ = (s, root = document) => root.querySelector(s);
const app = $('#app');
const dialog = $('#dialog');
const notice = $('#notice');
const key = 'group23-workspace-v1';
const routes = {
  setup:'Onboarding & Consent', home:'Dashboard', roles:'Saved Opportunities', role:'Opportunity Details',
  add:'Add Opportunity', checks:'Eligibility Check', checklist:'Readiness Checklist', docs:'Document Inventory',
  plan:'Application Plan', tracker:'Application Tracker', record:'Application Detail', calendar:'Deadline Calendar',
  interview:'Interview Preparation', follow:'Follow-up Schedule', settings:'Profile & Settings', help:'Help & Recovery'
};
const nav = [['Workspace',['home','roles','tracker','checklist']],['Planning',['docs','calendar','follow']],['Support',['settings','help']]];
const navNames = {roles:'Opportunities',checklist:'Checklist',docs:'Documents',tracker:'Tracker',follow:'Follow-ups',settings:'Settings',help:'Help',calendar:'Calendar'};
const criteria = ['Final-year student','CGPA of 3.0 or above','Portfolio with two case studies','Available for six months','Comfortable using Figma'];
const stageNames = ['Drafting','Applied','Interview','Closed'];
const setOptions = ['English','اردو'];
const dateOffset = (n=0) => {
  const d = new Date();
  d.setDate(d.getDate()+n);
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
};
const today = dateOffset();
function example(id,title,company,city,mode,days,stage='Saved'){
  return {id,title,company,city,mode,date:dateOffset(days),stage,source:'https://example.com/',via:'Company site',added:dateOffset(-4),verified:dateOffset(-4),notes:'Illustrative listing for the course demo.',criteria:[],tasks:[],prep:[],history:[]};
}
function seed(){
  const roles = [
    example('nexa','UX Design Intern','Nexa Labs','Lahore','Hybrid',2),
    example('indus','Data Analyst Intern','Indus Analytics','Pakistan','Remote',4,'Drafting'),
    example('ravi','Frontend Intern','Ravi Software','Islamabad','On site',6,'Drafting'),
    example('margalla','Product Design Intern','Margalla Tech','Lahore','Hybrid',8,'Applied'),
    example('sutlej','ML Intern','Sutlej AI','Pakistan','Remote',10,'Interview'),
    example('orbit','Marketing Intern','Orbit Media','Faisalabad','On site',15,'Closed')
  ];
  roles[0].notes = 'Work with the product design team on research, wireframes and prototypes. Six-month paid internship with mentorship.';
  roles[0].criteria = criteria.map((text,i)=>({text,status:i===2?'Unsure':'Met'}));
  roles[0].tasks = [{text:'Tailor CV to the design role',done:true},{text:'Verify portfolio has two case studies',done:false},{text:'Draft cover letter',done:false}];
  roles[0].stipend = 'PKR 40,000 / month';
  roles[3].submitted = dateOffset(-3);
  roles[3].channel = 'Employer portal';
  roles[3].doc = 'cv4';
  roles[4].interviewDate = dateOffset(3);
  roles[4].prep = [{text:'Research Sutlej AI’s products',done:true},{text:'Prepare three questions to ask',done:false},{text:'Practice a portfolio walkthrough',done:false}];
  return {setup:false,profile:{name:'Student',degree:'BS Computer Science',target:'UX Design Intern',grad:'January 2028',language:'English'},roles,
    docs:[{id:'cv4',title:'CV — Design',version:'v4',date:dateOffset(-2),status:'Ready'},{id:'cv3',title:'CV — General',version:'v3',date:dateOffset(-12),status:'Ready'},{id:'letter',title:'Cover letter',version:'v1',date:dateOffset(-4),status:'Draft'}],
    follow:[{id:'follow1',role:'margalla',date:dateOffset(5),channel:'Email',note:'Check application status',done:false},{id:'follow2',role:'sutlej',date:dateOffset(-2),channel:'Email',note:'Confirm interview agenda',done:false}]};
}
let view={};
let storeError='';
function load(){
  try {const value=JSON.parse(localStorage.getItem(key)); if(value && value.profile && Array.isArray(value.roles) && Array.isArray(value.docs) && Array.isArray(value.follow)) return value;}
  catch {storeError='Saved data is unavailable. You can continue in this tab. Export your work from Settings before closing it.';}
  return seed();
}
let state = load();
let toastTimer;
let draft = {};
let finishDialog;
const params = new URLSearchParams(location.search);
const preview = params.get('preview') === '1';
if (preview) state = seed();
const variant = preview ? params.get('variant') : '';
const previewState = preview ? params.get('state') : '';
const empty = () => previewState==='empty';
const html = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titleOf = route => navNames[route] || routes[route];
const uid = () => globalThis.crypto?.randomUUID?.() || String(Date.now())+Math.random().toString(16).slice(2);
const format = value => value && /^\d{4}-\d{2}-\d{2}$/.test(value)
  ? new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value+'T12:00:00')) : 'No date';
const current = (id) => state.roles.find(r=>r.id===id);
const safeLink = str => {try {const u=new URL(str); return ['https:','http:'].includes(u.protocol) ? u.href : '';} catch {return '';}};
function save(){try{localStorage.setItem(key,JSON.stringify(state));storeError='';return true;}catch{storeError='This browser could not save your changes. Export your work from Settings before closing this tab.';return false;}}
function tell(message,undo){
  clearTimeout(toastTimer);
  notice.innerHTML = '<span>'+html(message)+'</span>';
  if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{undo();setSaved('Change undone.');render();};notice.append(b);}
  toastTimer=setTimeout(()=>{notice.textContent='';},undo?12000:4200);
}
function setSaved(message,undo){tell(save()?message:storeError,undo);}
function confirmAction(title,description,label,action){
  finishDialog=action;
  dialog.innerHTML='<form method="dialog"><h2 id="dialog-title">'+html(title)+'</h2><p>'+html(description)+'</p><div class="form-actions"><button value="cancel" autofocus>Cancel</button><button class="primary" value="confirm">'+html(label)+'</button></div></form>';
  dialog.returnValue='cancel';dialog.showModal();
}
dialog.addEventListener('close',()=>{const action=finishDialog;finishDialog=null;if(dialog.returnValue==='confirm') action?.();});
function route(){
  const [name,id]=location.hash.slice(1).split('/');
  return {name:Object.hasOwn(routes,name)?name:(state.setup?'home':'setup'),id:id||'nexa'};
}
function go(name,id){const address='#'+name+(id?'/'+id:'');if(location.hash===address)render();else location.hash=address;}
const link = (label,to,id,css='') => '<a class="btn '+css+'" href="#'+to+(id?'/'+html(id):'')+'">'+html(label)+'</a>';
const button = (label, action, value='',css='') => '<button type="button" class="'+css+'" data-action="'+action+'" data-value="'+html(value)+'">'+html(label)+'</button>';
const tag = (label,kind='')=>'<span class="tag '+kind+'">'+html(label)+'</span>';
const panel = (title,body,css='')=>'<section class="panel '+css+'">'+(title?'<h2>'+html(title)+'</h2>':'')+body+'</section>';
const heading = (title,subtitle='',actions='')=>'<div class="pagehead"><div><h1 tabindex="-1">'+html(title)+'</h1>'+(subtitle?'<p>'+html(subtitle)+'</p>':'')+'</div>'+actions+'</div>';
const back = (label,route,id)=>'<div class="crumb"><a href="#'+route+(id?'/'+html(id):'')+'">← '+html(label)+'</a></div>';
const form = (type,body,action,cancel='')=>'<form data-form="'+type+'" novalidate><div class="formgrid">'+body+'</div><div class="form-actions">'+cancel+'<button type="submit" class="primary">'+html(action)+'</button></div></form>';
function field(label,name,value='',type='text',options={}){
  const e=view.errors?.[name];
  const id='input-'+name;
  const attr=' name="'+name+'" id="'+id+'"'+(options.required?' required':'')+(e?' aria-invalid="true"':'')+((e||options.hint)?' aria-describedby="'+id+'-hint"':'');
  let input;
  if(type==='textarea') input='<textarea'+attr+' maxlength="2000">'+html(value)+'</textarea>';
  else if(type==='select') input='<select'+attr+'>'+options.values.map(item=>{const [val,txt]=Array.isArray(item)?item:[item,item];return '<option value="'+html(val)+'"'+(value===val?' selected':'')+'>'+html(txt)+'</option>';}).join('')+'</select>';
  else input='<input'+attr+' type="'+type+'" value="'+html(value)+'" maxlength="240"'+(options.placeholder?' placeholder="'+html(options.placeholder)+'"':'')+'>';
  return '<label class="field '+(options.wide?'span':'')+'" for="'+id+'">'+html(label)+input+((e||options.hint)?'<small id="'+id+'-hint" class="'+(e?'err':'')+'">'+html(e||options.hint)+'</small>':'')+'</label>';
}
const check = (name,label,checked=false,attrs='')=>'<label class="check"><input type="checkbox" name="'+name+'" '+(checked?'checked ':'')+attrs+'><span>'+html(label)+'</span></label>';
const message = (text,style='warning')=>'<div class="banner '+style+'" role="'+(style==='errorbox'?'alert':'status')+'">'+html(text)+'</div>';
const blank = (title,body,actions='')=>'<section class="panel empty"><h2>'+html(title)+'</h2><p class="muted">'+html(body)+'</p><div class="actions">'+actions+'</div></section>';
const subrow = (title,meta,action='')=>'<div class="listrow row"><div><h3>'+html(title)+'</h3><p class="fine">'+html(meta)+'</p></div>'+action+'</div>';
const missing = ()=>heading('Record unavailable')+blank('This role may have been removed','Open your saved opportunities to continue.',link('Opportunities','roles'));
function setup(){
  const p = {...state.profile,...view.values};
  const ur = p.language==='اردو';
  return '<div class="setup"'+(ur?' lang="ur" dir="rtl"':'')+'>'+heading(ur?'اپنا انٹرن شپ ورک اسپیس ترتیب دیں':'Set up your internship workspace',ur?'آپ کا ریکارڈ اسی براؤزر میں محفوظ ہوتا ہے۔':'Choose your preferences and decide whether to store your work in this browser.')+
    panel(ur?'آپ کی ترجیحات':'Your preferences',form('setup',field(ur?'نام':'Display name','name',p.name)+field(ur?'ڈگری پروگرام':'Degree programme','degree',p.degree)+field(ur?'مطلوبہ کردار':'Target role','target',p.target)+field(ur?'متوقع گریجویشن':'Graduation window','grad',p.grad)+field(ur?'انٹرفیس کی زبان':'Setup language','language',p.language,'select',{values:setOptions})+
    '<div class="span">'+check('large',ur?'بڑا متن':'Larger text',p.large)+check('reduced',ur?'کم حرکت':'Reduce motion',p.reduced)+check('consent',ur?'میں اس براؤزر میں ڈیٹا محفوظ کرنے سے متفق ہوں۔':'I agree to store workspace data in this browser.',Boolean(view.values?.consent))+(view.errors?.consent?message(view.errors.consent,'errorbox'):'')+'</div>',ur?'ورک اسپیس کھولیں':'Open workspace',button(ur?'نمونہ دیکھیں':'Explore sample data','sample','','text')))+'</div>';
}
function dashboard(){
  const records=empty()?[]:state.roles;
  const due=records.filter(r=>r.date>=today && r.date<=dateOffset(7) && r.stage!=='Closed').sort((a,b)=>a.date.localeCompare(b.date));
  const pending=records.filter(r=>r.stage==='Applied');
  const follow=state.follow.filter(f=>!f.done && f.date>=today);
  const counts=[[records.length,'Saved roles'],[due.length,'Due this week'],[state.docs.filter(d=>d.status!=='Ready').length,'Docs need attention'],[pending.length,'Awaiting response']];
  return heading('Dashboard','Your internship deadlines, documents and applications in one place.')+'<div class="'+(variant==='B'?'alt-dashboard':'')+'"><section class="hero"><div><div class="eyebrow">Internship workspace</div><h2>Welcome, '+html(state.profile.name)+'</h2><p>'+due.length+' upcoming deadlines this week.</p></div>'+link('Add opportunity','add')+'</section>'+
    (records.length?'<div class="metrics">'+counts.map(([count,label])=>'<div class="stat"><strong>'+count+'</strong><span>'+html(label)+'</span></div>').join('')+'</div><div class="two"><div class="stack">'+panel('Due soon',due.length?due.slice(0,4).map(r=>subrow(r.title,r.company+' / '+format(r.date),link('View role','role',r.id))).join(''):'<p>No deadlines this week.</p>')+
    panel('Next actions',subrow('Review document versions','Your document inventory',link('Open documents','docs'))+subrow('Verify internship criteria','Review your personal readiness',link('Check eligibility','checks',records[0].id)))+'</div><div class="stack">'+
    panel('Application pipeline','<div class="chips">'+stageNames.map(stage=>tag(stage+' '+records.filter(r=>r.stage===stage).length)).join('')+'</div><p style="margin-top:12px">Where you’ve applied: '+html(pending.map(r=>r.company).join(', ')||'No recorded submissions')+'</p>'+link('Open tracker','tracker'))+
    panel('Follow-ups this week',follow.length?follow.slice(0,3).map(f=>subrow(f.note,format(f.date),link('View','follow',f.role))).join(''):'<p>No upcoming follow-ups.</p>')+'</div></div>':blank('No opportunities saved yet','Save a role and you’ll see upcoming deadlines here.',link('Add opportunity','add','','primary')))+'</div>';
}
function filtered(records,query){return records.filter(r=>[r.title,r.company,r.city].join(' ').toLowerCase().includes(query.toLowerCase()));}
function roleList(){
  const v=view.filters||{};
  let roles=filtered(empty()?[]:state.roles,v.search||'').filter(r=>(!v.stage||r.stage===v.stage)&&(!v.city||r.city===v.city)&&(!v.due||(v.due==='Due in 7 days'?r.date>=today&&r.date<=dateOffset(7):v.due==='Past deadline'?r.date<today:r.date>=today))&&(!v.ready||(v.ready==='All met'?r.criteria.length&&r.criteria.every(c=>c.status==='Met'):r.criteria.some(c=>c.status===v.ready))));
  if(v.order!=='Recently added') roles.sort((a,b)=>a.date.localeCompare(b.date));
  const filters='<form class="formrow" data-form="filter">'+field('Search saved roles','search',v.search)+field('Stage','stage',v.stage,'select',{values:[['','All stages'],'Saved',...stageNames]})+
    field('Location','city',v.city,'select',{values:[['','All locations'],...new Set(state.roles.map(r=>r.city).filter(Boolean))]})+field('Readiness','ready',v.ready,'select',{values:[['','All readiness'],'All met','Unsure','Unmet']})+
    field('Deadline window','due',v.due,'select',{values:[['','All deadlines'],'Due in 7 days','Upcoming','Past deadline']})+field('Sort by','order',v.order,'select',{values:['Deadline','Recently added']})+'<button class="primary">Apply filters</button>'+button('Clear filters','clear-filter','','text')+'</form>';
  const cards=roles.map(r=>'<article class="panel"><div class="row"><div><h2>'+html(r.title)+'</h2><p class="muted">'+html([r.company,r.city,r.mode].filter(Boolean).join(' / '))+'</p><div class="chips">'+tag(r.stage)+tag('Deadline '+format(r.date),'neutral')+(r.criteria.length?tag(r.criteria.filter(c=>c.status==='Met').length+'/'+r.criteria.length+' met','neutral'):'')+(safeLink(r.source)?'<a href="'+html(safeLink(r.source))+'" target="_blank" rel="noopener noreferrer">Source</a>':'')+'</div></div>'+link('View role','role',r.id)+'</div></article>').join('');
  return heading('Saved Opportunities',roles.length+' '+(roles.length===1?'role':'roles')+' shown',link('Add opportunity','add','','primary'))+'<div class="stack">'+panel('Find a saved role',filters)+
    (previewState==='loading'?panel('Loading saved roles','<div class="skeleton"></div><div class="skeleton"></div>'):roles.length?cards:blank('No opportunities match','Clear filters or save a new role.',button('Clear filters','clear-filter')+link('Add opportunity','add')))+'</div>';
}
function details(r){
  if(!r)return missing();
  const stale=previewState==='warning'||!r.verified||r.verified<dateOffset(-14);
  return back('Opportunities','roles')+heading(r.title,[r.company,r.city,r.mode].filter(Boolean).join(' / '),'<div class="actions">'+link('Check eligibility','checks',r.id,'primary')+link('Plan application','plan',r.id)+'</div>')+
    (stale?message('Verify the original posting before relying on this deadline.'):'')+
    '<div class="two"><div class="stack">'+panel('Role summary','<p>'+html(r.notes||'No notes recorded for this role.')+'</p><div class="chips">'+tag(r.stage)+tag('Deadline '+format(r.date),'neutral')+'</div>')+
    panel('Eligibility check',r.criteria.length?r.criteria.map(c=>subrow(c.text,'Personal assessment',tag(c.status,c.status==='Unsure'?'warn':c.status==='Unmet'?'bad':'done'))).join(''):blank('No criteria added','Add requirements from the original posting.',link('Add criteria','checks',r.id)))+
    '</div>'+panel('At a glance','<dl><dt>Deadline</dt><dd>'+format(r.date)+'</dd><dt>Work mode</dt><dd>'+html(r.mode||'Unspecified')+'</dd><dt>Stipend</dt><dd>'+html(r.stipend||'Unspecified')+'</dd><dt>Source</dt><dd>'+html(r.via||'Unspecified')+'</dd><dt>Added</dt><dd>'+format(r.added)+'</dd></dl><div class="actions" style="margin-top:15px">'+(safeLink(r.source)?'<a class="btn" href="'+html(safeLink(r.source))+'" target="_blank" rel="noopener noreferrer">Open original posting</a>'+button('Mark source verified','verify',r.id):'')+link('Edit opportunity','add',r.id)+'</div>')+'</div>';
}
function capture(r){
  const v={...(r||{}),...view.values};
  const alt=variant==='B';
  return back('Opportunities','roles')+heading(r?'Edit Opportunity':'Add Opportunity','Save the deadline and source so you can find the original posting later.')+
    '<div class="two '+(alt?'alt-capture':'')+'">'+panel(alt?'Role first':'Opportunity details',form('capture',
    field('Role title (required)','title',v.title,'text',{required:true,placeholder:'e.g. UX Design Intern'})+
    field('Application deadline (required)','date',v.date,'date',{required:true})+
    field('Company','company',v.company)+field('Location','city',v.city)+field('Work mode','mode',v.mode,'select',{values:[['','Choose a work mode'],'Hybrid','Remote','On site']})+field('Stipend','stipend',v.stipend)+
    field('Source URL','source',v.source,'url',{hint:'Use a full http or https link to the original posting.'})+
    field('Found via','via',v.via,'select',{values:[['','Choose a source'],'Company site','LinkedIn','Rozee','WhatsApp group','Friend','Other']})+
    field('Notes','notes',v.notes,'textarea',{wide:true}),r?'Save changes':'Save opportunity',link('Cancel',r?'role':'roles',r?.id,'text')))+
    panel('Before you save','<p>Only the role title and deadline are required. You can add the remaining information later.</p><p class="fine">Links are recorded for you to verify. Listings are entered manually.</p>')+'</div>';
}
function eligibility(r){
  if(!r)return missing();
  const items=empty()?[]:r.criteria;
  const count=status=>items.filter(c=>c.status===status).length;
  return back('Opportunity details','role',r.id)+heading('Eligibility Check',r.title+' / '+r.company,link('Readiness checklist','checklist',r.id))+
    '<div class="'+(variant==='B'?'alt-eligibility':'')+'"><div class="two"><div class="stack">'+
    panel('Requirements from the posting',items.length?items.map((c,i)=>'<div class="listrow"><fieldset class="seg"><legend>'+html(c.text)+'</legend><div class="chips">'+['Met','Unmet','Unsure'].map(s=>'<label><input type="radio" name="criterion'+i+'" data-criterion="'+i+'" value="'+s+'" '+(s===c.status?'checked':'')+'>'+s+'</label>').join('')+'</div></fieldset></div>').join(''):'<p>No criteria yet. Add a requirement from the original posting.</p>')+
    panel('Add a requirement','<form class="formrow" data-form="criterion" novalidate>'+field('Exact requirement','text',view.values?.text,'text',{required:true,placeholder:'e.g. Portfolio with two case studies'})+'<button>Add requirement</button></form>')+'</div>'+
    panel('Your readiness summary','<div class="chips">'+tag(count('Met')+' met')+tag(count('Unmet')+' unmet','bad')+tag(count('Unsure')+' unsure','warn')+'</div><p style="margin-top:12px">Use this as your own preparation checklist. The employer decides eligibility.</p>'+
    (items.filter(c=>c.status!=='Met').map(c=>'<p class="fine">'+html(c.status+': '+c.text)+'</p>').join(''))+(items.some(c=>c.status!=='Met')?button('Save gaps to checklist','criteria-tasks',r.id,'primary'):'')+
    '</div>')+'</div></div>';
}
function checklist(r){
  if(!r)return missing();
  const items=empty()?[]:r.tasks;
  const done=items.filter(t=>t.done).length;
  return back('Opportunity details','role',r.id)+heading('Readiness Checklist',r.title+' / '+r.company,link('Plan application','plan',r.id,'primary'))+
    '<div class="two">'+panel('Preparation tasks','<p>'+done+' of '+items.length+' complete</p><progress class="progress" aria-label="Checklist completion" max="'+Math.max(items.length,1)+'" value="'+done+'"></progress>'+
    (items.length?items.map((t,i)=>'<div class="listrow">'+check('task'+i,t.text,t.done,'data-task="'+i+'"')+'</div>').join(''):'<p>No readiness tasks yet. Add one below, or bring in an unsure criterion.</p>'))+
    panel('Add a task','<form class="formrow" data-form="task" novalidate>'+field('Action to complete','text',view.values?.text,'text',{required:true,placeholder:'e.g. Tailor my CV'})+'<button>Add task</button></form><div class="actions" style="margin-top:12px">'+link('Document inventory','docs')+link('Eligibility check','checks',r.id)+'</div>')+'</div>';
}
function documents(){
  return heading('Document Inventory','Keep track of document titles and versions. The files stay with you.')+
    '<div class="two"><div class="stack">'+((!empty()&&state.docs.length)?state.docs.map(d=>'<article class="panel row"><div><h2>'+html(d.title)+' <span class="muted">'+html(d.version)+'</span></h2><p class="fine">Updated '+format(d.date)+'</p></div><div class="actions">'+tag(d.status,d.status==='Ready'?'':'warn')+button('Edit','edit-doc',d.id)+'</div></article>').join(''):blank('No document records','Add a title and version to start a document inventory.'))+'</div>'+
    panel(view.doc?'Edit document record':'Add document record',form('doc',
    field('Document title','title',view.values?.title??view.doc?.title,'text',{required:true,wide:true})+
    field('Version','version',view.values?.version??view.doc?.version,'text',{required:true})+
    field('Last updated','date',view.values?.date??view.doc?.date??today,'date',{required:true})+
    field('Status','status',view.values?.status??view.doc?.status,'select',{values:['Ready','Draft','Missing']}),'Save document'))+'</div>';
}
const docOptions=()=>[['','Choose a document version'],...state.docs.map(d=>[d.id,d.title+' '+d.version])];
function plan(r){
  if(!r)return missing();
  const ready=r.tasks.filter(t=>t.done).length;
  return back('Readiness checklist','checklist',r.id)+heading('Application Plan',r.title+' / Due '+format(r.date),link('Application detail','record',r.id,'primary'))+
    '<div class="two">'+panel('Application checklist','<p>'+ready+' of '+r.tasks.length+' tasks complete</p>'+
    (r.tasks.length?r.tasks.map((t,i)=>'<div class="listrow">'+check('task'+i,t.text,t.done,'data-task="'+i+'"')+'</div>').join(''):'<p>No preparation tasks yet.</p>')+
    '<div class="actions" style="margin-top:14px">'+link('Manage checklist','checklist',r.id)+link('Record submission','record',r.id)+'</div>')+
    panel('Document version',(!r.doc||previewState==='warning'?message('Choose a document version before recording what you sent.'):'')+
    form('plan',field('CV version','doc',r.doc,'select',{values:docOptions(),wide:true}),'Save plan',link('Documents','docs','','text')))+'</div>';
}
function tracker(){
  const items=(empty()?[]:state.roles).filter(r=>stageNames.includes(r.stage)&&!r.archived);
  const filter=view.stage||'';
  const list=stage=>items.filter(r=>r.stage===stage);
  const card=r=>'<article class="mini" draggable="true" data-drag="'+html(r.id)+'"><h3>'+html(r.title)+'</h3><p>'+html(r.company)+'</p><p>Due '+format(r.date)+'</p>'+link('Open application','record',r.id)+'</article>';
  return heading('Application Tracker','Stages describe the progress you record.',link('Saved opportunities','roles'))+
    panel('View options','<div class="actions">'+button(view.list?'Board view':'List view','tracker-view')+
    ['','Drafting','Applied','Interview','Closed'].map(s=>button(s||'All stages','tracker-stage',s,(s===filter?'primary':''))).join('')+'</div>')+
    '<div style="margin-top:16px">'+(items.length?(view.list?panel('Applications',items.filter(r=>!filter||r.stage===filter).map(r=>subrow(r.title,r.company+' / '+r.stage,link('Open application','record',r.id))).join('')||'<p>No applications in this stage.</p>'):
    '<div class="board">'+stageNames.filter(s=>!filter||s===filter).map(stage=>'<section class="column" data-drop="'+stage+'"><h2>'+stage+' '+tag(list(stage).length,'neutral')+'</h2>'+(list(stage).length?list(stage).map(card).join(''):'<p class="fine">No applications in this stage.</p>')+'</section>').join('')+'</div>'):
    blank('No applications recorded','Open an opportunity to plan it or record a submission.',link('Saved opportunities','roles')))+'</div>';
}
function record(r){
  if(!r)return missing();
  const v={...r,...view.values};
  return back('Application tracker','tracker')+heading('Application Detail',r.title+' / '+r.company,'<div class="actions">'+link('Interview prep','interview',r.id)+link('Add follow-up','follow',r.id)+'</div>')+
    '<div class="two"><div class="stack">'+panel('Application record',form('record',
    field('Application stage','stage',v.stage,'select',{values:['Saved',...stageNames]})+field('Submission date','submitted',v.submitted,'date')+
    field('Submission channel','channel',v.channel,'select',{values:[['','Choose a channel'],'Employer portal','Email','Job board','In person','Other']})+
    field('Application deadline','date',v.date,'date',{required:true,hint:'Changes also appear on the dashboard and calendar.'})+
    field('Document version sent','doc',v.doc,'select',{values:docOptions(),wide:true}),'Save application record'))+
    panel('Manage record','<div class="actions">'+button(r.archived?'Restore from archive':'Archive application','archive',r.id)+button('Delete opportunity','delete',r.id,'danger')+'</div>')+'</div>'+
    panel('Activity',r.history.length?r.history.slice().reverse().map(event=>subrow(event.label,format(event.date))).join(''):'<p>Saved to opportunities on '+format(r.added)+'.</p>')+'</div>';
}
function calendar(){
  const month=view.month||today.slice(0,7);
  const [year,m]=month.split('-').map(Number);
  const length=new Date(year,m,0).getDate();
  const offset=(new Date(year,m-1,1).getDay()+6)%7;
  const events=empty()?[]:[
    ...state.roles.map(r=>({date:r.date,title:r.title+' deadline',path:'record',id:r.id})),
    ...state.roles.filter(r=>r.interviewDate).map(r=>({date:r.interviewDate,title:r.title+' interview',path:'interview',id:r.id})),
    ...state.follow.filter(f=>!f.done).map(f=>({date:f.date,title:f.note+' follow-up',path:'follow',id:f.role}))
  ].filter(e=>e.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date));
  const monthName=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}).format(new Date(year,m-1,1));
  const days=Array.from({length},(_,i)=>{const date=month+'-'+String(i+1).padStart(2,'0');
    return '<div class="day '+(date===today?'today':'')+'"><strong>'+(i+1)+'</strong>'+events.filter(e=>e.date===date).map(e=>'<a href="#'+e.path+'/'+html(e.id)+'">'+html(e.title)+'</a>').join('')+'</div>';}).join('');
  return heading('Deadline Calendar','Open a deadline to correct the date on the application record.')+panel(monthName,
    '<div class="actions" style="margin-bottom:14px">'+button('Previous month','month','-1')+button('Current month','month','0')+button('Next month','month','1')+
    button(view.agenda?'Month view':'Agenda view','agenda')+'</div>'+
    (events.length===0?'<p>No dates scheduled this month.</p>':'')+
    (view.agenda?events.map(e=>subrow(e.title,format(e.date),link('Open event',e.path,e.id))).join(''):
    '<div class="calendar">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<strong>'+d+'</strong>').join('')+'<div aria-hidden="true"></div>'.repeat(offset)+days+'</div>'));
}
function interview(r){
  if(!r)return missing();
  const items=empty()?[]:r.prep;
  return back('Application detail','record',r.id)+heading('Interview Preparation',r.title+' / '+r.company,link('Set a follow-up','follow',r.id))+
    '<div class="two">'+panel('Preparation checklist',(items.length?items.map((t,i)=>check('prep'+i,t.text,t.done,'data-prep="'+i+'"')).join(''):'<p>No interview preparation tasks yet.</p>')+
    '<form class="formrow" data-form="prep" novalidate>'+field('Question or preparation task','text',view.values?.text,'text',{required:true})+'<button>Add item</button></form>')+
    panel('Interview details',form('interview',field('Interview date','interviewDate',view.values?.interviewDate??r.interviewDate,'date',{wide:true})+field('Private notes','interviewNotes',view.values?.interviewNotes??r.interviewNotes,'textarea',{wide:true}),'Save interview notes'))+'</div>';
}
function follow(r){
  const list=(empty()?[]:state.follow).filter(f=>!f.done&&current(f.role)).sort((a,b)=>a.date.localeCompare(b.date));
  const v={...view.follow,...view.values};
  return heading('Follow-up Schedule','Plan messages and status checks for your applications.')+'<div class="two"><div class="stack">'+
    (list.length?list.map(f=>'<article class="panel"><div class="row"><div><h2>'+html(f.note)+'</h2><p>'+html(current(f.role).company)+' / '+html(f.channel)+' / '+format(f.date)+'</p></div>'+tag(f.date<today||previewState==='warning'?'Overdue':'Scheduled',f.date<today||previewState==='warning'?'warn':'')+'</div><div class="actions">'+button('Mark done','finish-follow',f.id)+button('Reschedule','edit-follow',f.id)+'</div></article>').join(''):
    blank('No follow-ups scheduled','Add a record with the date and channel for your next check-in.'))+'</div>'+
    panel(view.follow?'Reschedule follow-up':'Add a follow-up',form('follow',
    field('Application','role',v.role??r?.id,'select',{values:[['','Choose a role'],...state.roles.map(t=>[t.id,t.title+' / '+t.company])],required:true,wide:true})+
    field('Follow-up date','date',v.date,'date',{required:true})+
    field('Channel','channel',v.channel,'select',{values:['Email','Phone','Job board','Other']})+
    field('Reminder note','note',v.note,'text',{required:true,wide:true}),'Save follow-up'))+'</div>';
}
function settings(){
  const p={...state.profile,...view.values};
  return heading('Profile & Settings','Manage your local profile, accessibility and data.')+'<div class="two">'+panel('Personal preferences',
    form('settings',field('Display name','name',p.name)+field('Degree programme','degree',p.degree)+field('Target role','target',p.target)+field('Graduation window','grad',p.grad)+
    field('Setup language','language',p.language,'select',{values:setOptions,hint:'Urdu is available on the setup screen.'})+
    '<div class="span">'+check('large','Larger text',p.large)+check('reduced','Reduce motion',p.reduced)+check('contrast','Higher contrast',p.contrast)+'</div>','Save preferences'))+
    panel('Data & privacy','<p>Your records stay in this browser. You can save an export before clearing them.</p><div class="actions">'+button('Export my data','export')+button('Clear workspace data','clear','','danger')+link('Revisit setup','setup')+'</div>')+'</div>';
}
const faqs=[
  ['How do I add an opportunity?','Open Add Opportunity, enter a role title and deadline, then save. Add the original URL if available.'],
  ['What does Unsure mean?','You need to verify the requirement. Save the gap to your checklist so it has a next action.'],
  ['Where is my data stored?','The app stores workspace data locally in your browser after you agree to local storage.'],
  ['Can I work offline?','Once the app has loaded and cached, you can open it offline and work with local records. External posting links require a connection.'],
  ['How do I export my applications?','Open Profile & Settings and choose Export my data. A JSON copy downloads to your device.']
];
function help(){
  const q=(view.help||'').toLowerCase();
  const visible=faqs.filter(f=>f.join(' ').toLowerCase().includes(q));
  return heading('Help & Recovery','Find answers and return to unfinished work.')+'<div class="two">'+panel('Frequently asked questions',
    '<form class="formrow" data-form="help">'+field('Search help','search',view.help)+'<button>Search</button></form>'+
    (visible.length?visible.map(([t,b])=>'<details><summary>'+html(t)+'</summary><p>'+html(b)+'</p></details>').join(''):'<p>No help articles match that search.</p>'))+
    panel('Recover an opportunity draft','<p>Return to the most recent unfinished opportunity form on this device.</p>'+button('Recover last draft','recover'))+'</div>';
}
const pages={setup,home:dashboard,roles:roleList,role:details,add:capture,checks:eligibility,checklist,docs:documents,plan,tracker,record,calendar,interview,follow,settings,help};
const branch={role:'roles',add:'roles',checks:'roles',plan:'checklist',record:'tracker',interview:'tracker'};
function render(focus=false){
  const {name,id}=route();
  const recordId=name==='add'&&!location.hash.includes('/')?null:id;
  const lang=state.profile.language;
  document.body.classList.toggle('large',!!state.profile.large);
  document.body.classList.toggle('reduced',!!state.profile.reduced);
  document.body.classList.toggle('contrast',!!state.profile.contrast);
  document.documentElement.lang=name==='setup'&&(view.values?.language||lang)==='اردو'?'ur':'en';
  document.title=routes[name]+' | Internship Workspace';
  const offline=!navigator.onLine||previewState==='offline';
  const banners=(offline?message('You’re offline. Your saved workspace is still available. Original posting links need an internet connection.'):'' )+
    (storeError?message(storeError,'errorbox'):'')+
    ({server:message('The service is temporarily unavailable. Retry or continue with your local records.','errorbox'),session:message('Your account session has expired. Local records are still available while you sign in again.'),permission:message('Notifications are blocked. Keep using in-app reminders or enable notifications in browser settings.'),success:message('Changes saved to this workspace.','success')}[previewState]||'');
  const sidebar='<aside><a class="brand" href="#home"><span class="mark" aria-hidden="true">IW</span><span>Internship<br>Workspace</span></a>'+
    nav.map(([label,items])=>'<nav class="navgroup" aria-label="'+label+'"><div class="navlabel">'+label+'</div>'+items.map(n=>'<a class="navlink" href="#'+n+'" '+((branch[name]||name)===n?'aria-current="page"':'')+'>'+titleOf(n)+'</a>').join('')+'</nav>').join('')+
    '<p class="local">'+(state.setup?'Local workspace':'Sample workspace')+'</p></aside>';
  const top='<header class="top"><strong>'+html(routes[name])+'</strong><div class="actions"><form class="short-search" data-form="quick-search"><input name="search" aria-label="Search saved roles" placeholder="Search saved roles"><button class="text">Search</button></form>'+link('Add opportunity','add','','primary')+'</div></header>';
  app.innerHTML='<div class="shell">'+sidebar+'<div>'+top+'<main id="main" tabindex="-1">'+banners+pages[name](current(recordId))+'</main></div></div>';
  if(focus) $('h1',app)?.focus({preventScroll:true});
}
function error(values,errors){view.values=values;view.errors=errors;render();const selector=Object.keys(errors)[0];($('#input-'+selector)||$('input[name="'+selector+'"]'))?.focus();}
function validDate(date){return Boolean(date&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date)));}
function isReady(){if(state.setup)return true;tell('You can practice with sample records. Open setup to save changes across sessions.');return false;}
function changed(message,undo){if(state.setup)setSaved(message,undo);else tell(message,undo);}
function trackHistory(r,label){r.history.push({label,date:today});}
function changeStage(r,stage){
  const previous=r.stage;
  r.stage=stage;
  trackHistory(r,'Stage changed to '+stage);
  changed('Stage changed to '+stage+'.',()=>{r.stage=previous;trackHistory(r,'Stage change undone');});
  render();
}
const saveForm={
  setup(v){if(!v.consent){error(v,{consent:'Agree to local storage or choose Explore sample data.'});return;}
    state.profile={...state.profile,...v,name:v.name||'Student'};delete state.profile.consent;state.setup=true;setSaved('Workspace preferences saved.');go('home');},
  settings(v){if(!isReady())return;state.profile={...state.profile,...v,name:v.name||'Student'};setSaved('Preferences saved.');view={};render();},
  capture(v,r){const e={};if(!v.title)e.title='Enter a role title.';if(!validDate(v.date))e.date='Choose an application deadline.';if(v.source&&!safeLink(v.source))e.source='Enter a full http or https URL.';
    if(Object.keys(e).length){error(v,e);return;}
    const record=r||{id:uid(),stage:'Saved',criteria:[],tasks:[],prep:[],history:[],added:today};
    const verified=record.source===v.source?record.verified:'';
    Object.assign(record,v,{verified});
    if(!r)state.roles.push(record);
    delete draft[location.hash];try{localStorage.removeItem(key+'-draft');}catch{}
    changed(r?'Opportunity updated.':'Opportunity saved.');go('role',record.id);},
  filter(v){view.filters=v;render();$('h1').focus();},
  'quick-search'(v){if(route().name==='roles'){view.filters={search:v.search};render(true);return;}nextSearch=v.search;go('roles');},
  criterion(v,r){if(!v.text)return error(v,{text:'Enter the exact requirement from the posting.'});
    if(r.criteria.some(c=>c.text.toLowerCase()===v.text.toLowerCase()))return error(v,{text:'This requirement is already on the list.'});
    r.criteria.push({text:v.text,status:'Unsure'});view={};changed('Requirement added as Unsure.');render();$('#input-text')?.focus();},
  task(v,r){if(!v.text)return error(v,{text:'Describe the task to complete.'});r.tasks.push({text:v.text,done:false});view={};changed('Task added.');render();$('#input-text')?.focus();},
  prep(v,r){if(!v.text)return error(v,{text:'Enter a question or preparation task.'});r.prep.push({text:v.text,done:false});view={};changed('Preparation item added.');render();$('#input-text')?.focus();},
  doc(v){const e={};if(!v.title)e.title='Enter a document title.';if(!v.version)e.version='Enter a version, such as v1.';if(!validDate(v.date))e.date='Choose a date.';
    if(Object.keys(e).length)return error(v,e);
    if(view.doc)Object.assign(view.doc,v);else state.docs.push({id:uid(),...v});view={};changed('Document record saved.');render();},
  plan(v,r){r.doc=v.doc;if(r.stage==='Saved'){r.stage='Drafting';trackHistory(r,'Application plan created');}changed('Application plan saved.');render();},
  record(v,r){
    const e={};if(!validDate(v.date))e.date='Choose an application deadline.';
    if(v.submitted&&v.submitted>today)e.submitted='Enter a submission date on or before today.';
    if(['Applied','Interview'].includes(v.stage)){if(!validDate(v.submitted))e.submitted='Enter the date you submitted the application.';if(!v.channel)e.channel='Choose where you submitted the application.';}
    if(Object.keys(e).length)return error(v,e);
    const commit=()=>{const prev={...r,history:[...r.history]};Object.assign(r,v);trackHistory(r,'Application record updated ('+r.stage+')');view={};changed('Application record saved.',()=>Object.assign(r,prev));render();};
    if(v.date!==r.date&&v.date<today){confirmAction('Save a past deadline?','This deadline has already passed. Save it only if you are correcting a historical record.','Save past date',commit);return;}
    if(v.submitted&&v.submitted!==r.submitted){confirmAction('Record this submission?','Check the date and channel. This records your application in the workspace.','Record submission',commit);return;}
    commit();},
  interview(v,r){Object.assign(r,v);changed('Interview notes saved.');render();},
  follow(v){const e={};if(!current(v.role))e.role='Choose an application.';if(!validDate(v.date))e.date='Choose a follow-up date.';if(!v.note)e.note='Enter a short reminder note.';
    if(Object.keys(e).length)return error(v,e);
    if(view.follow)Object.assign(view.follow,v);
    else state.follow.push({id:uid(),...v,done:false});
    view={};changed('Follow-up scheduled.');render();},
  help(v){view.help=v.search;render();$('#input-search')?.focus();}
};
let nextSearch=null;
app.addEventListener('submit',e=>{
  const f=e.target.closest('[data-form]');if(!f)return;
  e.preventDefault();
  const type=f.dataset.form;
  const v=Object.fromEntries(Array.from(new FormData(f),([k,val])=>[k,String(val).trim()]));
  for(const box of f.querySelectorAll('input[type=checkbox]'))v[box.name]=box.checked;
  const {id,name}=route();
  saveForm[type]?.(v,name==='add'&&!location.hash.includes('/')?null:current(id));
});
app.addEventListener('input',e=>{
  const f=e.target.closest('[data-form="capture"]');
  if(!f)return;
  draft[location.hash]=Object.fromEntries(new FormData(f));
  if(state.setup)try{localStorage.setItem(key+'-draft',JSON.stringify({hash:location.hash,values:draft[location.hash]}));}catch{}
});
app.addEventListener('change',e=>{
  const q=e.target;
  const r=current(route().id);
  if(q.name==='language'&&route().name==='setup'){
    const values=Object.fromEntries(new FormData(q.form));
    for(const box of q.form.querySelectorAll('input[type=checkbox]'))values[box.name]=box.checked;
    view.values=values;render();$('#input-language')?.focus();return;
  }
  if(!r)return;
  const n=q.dataset.criterion,t=q.dataset.task,p=q.dataset.prep;
  if(n!==undefined){r.criteria[n].status=q.value;changed('Criterion marked '+q.value+'.');render();$('input[name="criterion'+n+'"]:checked')?.focus();}
  if(t!==undefined){r.tasks[t].done=q.checked;changed(q.checked?'Task completed.':'Task reopened.');render();$('[data-task="'+t+'"]')?.focus();}
  if(p!==undefined){r.prep[p].done=q.checked;changed(q.checked?'Preparation item completed.':'Preparation item reopened.');render();$('[data-prep="'+p+'"]')?.focus();}
});
const actions={
  sample(){go('home');},
  'clear-filter'(){view.filters={};render();},
  verify(id){const r=current(id);r.verified=today;changed('Source marked verified today.');render();},
  'criteria-tasks'(id){const r=current(id);r.criteria.filter(c=>c.status!=='Met').forEach(c=>{const text=(c.status==='Unsure'?'Verify: ':'Resolve: ')+c.text;if(!r.tasks.some(task=>task.text===text))r.tasks.push({text,done:false});});changed('Readiness gaps saved to checklist.');go('checklist',id);},
  'edit-doc'(id){view={doc:state.docs.find(d=>d.id===id)};render();$('#input-title')?.focus();},
  'tracker-view'(){view.list=!view.list;render();$('[data-action="tracker-view"]')?.focus();},
  'tracker-stage'(stage){view.stage=stage;render();},
  archive(id){const r=current(id);r.archived=!r.archived;changed(r.archived?'Application archived.':'Application restored.',()=>{r.archived=!r.archived;});render();},
  delete(id){const r=current(id);confirmAction('Delete this opportunity?','This removes '+r.title+' and its linked follow-ups from the workspace. You can undo the deletion briefly.','Delete opportunity',()=>{
    const old=state.roles.indexOf(r);const follow=state.follow.filter(f=>f.role===id);
    state.roles.splice(old,1);state.follow=state.follow.filter(f=>f.role!==id);
    changed('Opportunity deleted.',()=>{state.roles.splice(old,0,r);state.follow.push(...follow);});go('roles');
  });},
  month(step){const [y,m]=(view.month||today.slice(0,7)).split('-').map(Number);const d=step==='0'?new Date(today+'T12:00:00'):new Date(y,m-1+Number(step),1);view.month=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render();},
  agenda(){view.agenda=!view.agenda;render();},
  'finish-follow'(id){const f=state.follow.find(x=>x.id===id);f.done=true;changed('Follow-up marked done.',()=>{f.done=false;});render();},
  'edit-follow'(id){view={follow:state.follow.find(x=>x.id===id)};render();$('#input-date')?.focus();},
  export(){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='internship-workspace.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);tell('Workspace export downloaded.');},
  clear(){confirmAction('Clear workspace data?','This clears '+state.roles.length+' opportunities, '+state.docs.length+' document records and '+state.follow.length+' follow-ups on this device. Export first if you need a copy.','Clear workspace',()=>{
    const old=structuredClone(state);state={...seed(),setup:true,profile:state.profile,roles:[],docs:[],follow:[]};draft={};try{localStorage.removeItem(key+'-draft');}catch{}
    changed('Workspace records cleared.',()=>{state=old;});go('home');
  });},
  recover(){let recovery;try{recovery=JSON.parse(localStorage.getItem(key+'-draft'));}catch{}if(!recovery){const hash=Object.keys(draft).at(-1);if(hash)recovery={hash,values:draft[hash]};}
    if(!recovery)return tell('No saved draft is available. Start a new opportunity from the dashboard.');
    if(!/^#add(?:\/[a-z0-9-]+)?$/i.test(recovery.hash))return tell('This draft cannot be opened.');
    draft[recovery.hash]=recovery.values;if(location.hash===recovery.hash){view.values=recovery.values;render(true);}else location.hash=recovery.hash;tell('Opportunity draft restored.');}
};
app.addEventListener('click',e=>{const target=e.target.closest('[data-action]');if(target)actions[target.dataset.action]?.(target.dataset.value);});
app.addEventListener('dragstart',e=>{const card=e.target.closest('[data-drag]');if(card)e.dataTransfer.setData('text/plain',card.dataset.drag);});
app.addEventListener('dragover',e=>{if(e.target.closest('[data-drop]'))e.preventDefault();});
app.addEventListener('drop',e=>{const target=e.target.closest('[data-drop]');if(!target)return;e.preventDefault();
  const r=current(e.dataTransfer.getData('text/plain'));if(!r||r.stage===target.dataset.drop)return;
  if(['Applied','Interview'].includes(target.dataset.drop)&&!(r.submitted&&r.channel)){tell('Add a submission date and channel before moving to '+target.dataset.drop+'.');view.nextStage=target.dataset.drop;go('record',r.id);return;}
  changeStage(r,target.dataset.drop);
});
window.addEventListener('hashchange',()=>{
  const nextStage=view.nextStage;
  view={};
  if(nextSearch!==null&&route().name==='roles'){view.filters={search:nextSearch};nextSearch=null;}
  if(nextStage&&route().name==='record')view.values={stage:nextStage};
  if(route().name==='add'&&draft[location.hash])view.values=draft[location.hash];
  window.scrollTo(0,0);render(true);
});
window.addEventListener('offline',()=>render());
window.addEventListener('online',()=>render());
if(previewState==='error')view.errors={title:'Enter a role title.',consent:'Agree to local storage or choose Explore sample data.',submitted:'Enter the date you submitted the application.'};
if(previewState==='complete') state.roles[0].tasks.forEach(t=>t.done=true);
if(previewState==='filtered') view.stage='Applied';
if(previewState==='focused') requestAnimationFrame(()=>$('#input-version')?.focus());
if(previewState==='filled') view.values={title:'UX Design Intern',company:'Nexa Labs',city:'Lahore',date:dateOffset(2),source:'https://example.com/',mode:'Hybrid',via:'Company site'};
if(previewState==='corrected') view.values={stage:'Applied',submitted:dateOffset(-1),channel:'Employer portal'};
if(previewState==='urdu') state.profile.language='اردو';
render();
if(previewState==='confirm') {
  if(route().name==='settings')actions.clear();
  else if(route().name==='record')actions.delete(route().id);
}
if('serviceWorker' in navigator && !preview) navigator.serviceWorker.register('./sw.js').catch(()=>{});

