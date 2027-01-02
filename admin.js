const SUPABASE_URL='https://uinvowtypvcscnbmpfct.supabase.co',KEY='sb_publishable_QfHlOLYsUcr2KaztSrux4A_nkbW6atK';const sb=window.supabase.createClient(SUPABASE_URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});const $=id=>document.getElementById(id);let session=null,events=[],activeEvent=null,posterPath=null,galleryPaths=[],activeRegistrations=[];
const notice=(msg,bad=false)=>{$('adminNotice').textContent=msg;$('adminNotice').style.color=bad?'#f0a49a':'#d8c08e';};
async function boot(){
 try{
  const {data,error}=await sb.auth.getSession();if(error)throw error;session=data.session;
  if(!session){notice('Sign in with the designated, verified JIDO admin account. Redirecting…',true);location.replace('auth.html?admin=required');return;}
  const {data:userData,error:userErr}=await sb.auth.getUser();
  const user=userData?.user;
  if(userErr||!user){
   notice('Your account could not be verified. Please sign in again.',true);
   location.replace('auth.html?admin=required');
   return;
  }
  const ADMIN_EMAILS=['bl.sc.u4aie25038@bl.students.amrita.edu','bl.en.u4rae24044@bl.students.amrita.edu','bl.sc.u4aie25241@bl.students.amrita.edu','bl.en.u4ece24152@bl.students.amrita.edu'];
  if(!ADMIN_EMAILS.includes(user.email?.toLowerCase())||!(user.email_confirmed_at||user.confirmed_at)){
   notice('Administrator access is restricted. Your student account remains signed in; returning you to the public JIDO site.',true);
   location.replace('index.html?admin=restricted');
   return;
  }
  $('adminIdentity').textContent=user.email;
  await Promise.all([loadEvents(),loadSiteContent()]);
 }catch(error){console.error('JIDO admin startup:',error);notice('The Command Centre could not initialize: '+(error.message||'Unknown error'),true);$('adminIdentity').textContent='Access check failed';}
}
async function loadSiteContent(){const {data,error}=await sb.from('jido_site_content').select('content_key,content_value');if(error){notice(error.message,true);return;}const values=Object.fromEntries((data||[]).map(x=>[x.content_key,x.content_value]));$('contentAboutTitle').value=values.home_about_title||'';$('contentAboutBody').value=values.home_about_body||'';$('contentWhatsappTitle').value=values.home_whatsapp_title||'';$('contentWhatsappUrl').value=values.home_whatsapp_url||'';}
$('siteContentForm').onsubmit=async e=>{e.preventDefault();const rows=[['home_about_title','Homepage about title',$('contentAboutTitle').value],['home_about_body','Homepage about description',$('contentAboutBody').value],['home_whatsapp_title','Homepage WhatsApp heading',$('contentWhatsappTitle').value],['home_whatsapp_url','Homepage WhatsApp link',$('contentWhatsappUrl').value]].map(([content_key,label,content_value])=>({content_key,label,content_value,updated_by:session.user.id,updated_at:new Date().toISOString()}));const {data:savedRows,error}=await sb.from('jido_site_content').upsert(rows,{onConflict:'content_key'}).select('content_key');if(error)notice(error.message,true);else if((savedRows||[]).length!==4)notice('Supabase did not confirm all four homepage fields. Check administrator permissions and retry.',true);else{await loadSiteContent();notice('All four homepage fields were saved to Supabase. The public homepage will load the new values on refresh.');}};
async function loadEvents(){const {data,error}=await sb.from('jido_events').select('*').order('created_at',{ascending:false});if(error){notice(error.message,true);return;}events=data||[];$('eventCount').textContent=events.length;$('publishedCount').textContent=events.filter(e=>e.published).length;renderEvents();await loadRegistrationCount();}
function toLocalDateTimeInput(value){if(!value)return '';const d=new Date(value);if(Number.isNaN(d.getTime()))return '';const local=new Date(d.getTime()-d.getTimezoneOffset()*60000);return local.toISOString().slice(0,16);}
function eventRegistrationStatus(e){if(!e.registration_open)return 'Applications closed';if(e.scheduled_open_at&&new Date(e.scheduled_open_at).getTime()>Date.now())return 'Opens '+new Date(e.scheduled_open_at).toLocaleString();return 'Applications open';}
function renderEvents(){$('eventList').innerHTML=events.length?events.map(e=>'<article class="admin-event"><img src="'+(e.poster_path?sb.storage.from('jido-event-assets').getPublicUrl(e.poster_path).data.publicUrl:'jidologo.png')+'" alt=""><div class="admin-event-copy"><strong>'+esc(e.title)+'</strong><small>Published · '+(e.registration_open?'Applications open':'Applications closed')+'</small></div><div class="admin-event-actions"><button data-edit="'+e.id+'">Edit</button><button data-reg="'+e.id+'">Attendees</button><button class="danger" data-del="'+e.id+'">Delete</button></div></article>').join(''):'<div class="admin-empty">No events yet. Create the first event using the editor.</div>';}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function loadRegistrationCount(){const {count,error}=await sb.from('jido_event_registrations').select('id',{count:'exact',head:true});$('registrationCount').textContent=error?'—':count??0;}
function clearEditor(){$('eventEditor').reset();$('eventId').value='';$('eventCategory').value='Workshop';$('eventFields').value='Full name, Phone number, Roll number';$('eventRegistration').checked=true;$('eventOpenAt').value='';$('editorTitle').textContent='Create an event';$('posterPreview').innerHTML='';posterPath=null;galleryPaths=[];activeEvent=null;}
$('newEvent').onclick=clearEditor;$('cancelEdit').onclick=clearEditor;$('refreshEvents').onclick=loadEvents;
$('eventTitle').addEventListener('input',()=>{if(!$('eventId').value)$('eventSlug').value=$('eventTitle').value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');});
$('eventPoster').onchange=()=>{const f=$('eventPoster').files[0];if(f)$('posterPreview').innerHTML='<img src="'+URL.createObjectURL(f)+'" alt="Poster preview">';};
async function optimizeEventImage(file){
 if(file.size<=400*1024||typeof createImageBitmap!=='function')return file;
 let bitmap=null;
 try{
  bitmap=await createImageBitmap(file);
  const maxEdge=1800,scale=Math.min(1,maxEdge/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext('2d');
  if(!context)return file;
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82));
  if(!blob||blob.type!=='image/webp'||blob.size>=file.size)return file;
  const stem=file.name.replace(/\.[^.]+$/,'');
  return new File([blob],stem+'.webp',{type:'image/webp',lastModified:Date.now()});
 }catch(error){
  console.warn('JIDO image optimization skipped; uploading the original image.',error);
  return file;
 }finally{if(bitmap&&typeof bitmap.close==='function')bitmap.close();}
}
async function upload(file,prefix){
 if(!file)return null;
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>20*1024*1024)throw new Error('Choose a JPG, PNG or WebP image under 20 MB.');
 const optimized=await optimizeEventImage(file);
 if(optimized.size>10*1024*1024)throw new Error('This image is still over 10 MB after compression. Choose a smaller image.');
 const path=prefix+'/'+crypto.randomUUID()+'-'+optimized.name.replace(/[^a-zA-Z0-9._-]/g,'-');
 const {error}=await sb.storage.from('jido-event-assets').upload(path,optimized,{upsert:false,contentType:optimized.type});
 if(error)throw error;
 return path;
}
$('eventEditor').onsubmit=async e=>{e.preventDefault();try{notice('Saving event…');const id=$('eventId').value;const poster=await upload($('eventPoster').files[0],'posters');const gallery=Array.from($('eventGallery').files);const uploaded=[];for(const file of gallery)uploaded.push(await upload(file,'gallery'));const title=$('eventTitle').value.trim(),slug=$('eventSlug').value.trim().toLowerCase();if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))throw new Error('Use a URL slug with lowercase letters, numbers and hyphens.');const fields=$('eventFields').value.split(',').map(x=>x.trim()).filter(Boolean).map((label,i)=>({id:i===0?'full_name':i===1?'phone':'field_'+(i+1),label,type:'text',required:i===0}));const payload={title,slug,category:$('eventCategory').value.trim()||'Event',summary:$('eventSummary').value.trim(),description:$('eventDescription').value.trim(),event_date:$('eventDate').value?new Date($('eventDate').value).toISOString():null,venue:$('eventVenue').value.trim(),poster_path:poster||activeEvent?.poster_path||null,gallery_paths:[...(activeEvent?.gallery_paths||[]),...uploaded],published:true,registration_open:$('eventRegistration').checked,scheduled_open_at:$('eventOpenAt').value?new Date($('eventOpenAt').value).toISOString():null,form_fields:fields,updated_at:new Date().toISOString()};let result=id?await sb.from('jido_events').update(payload).eq('id',id).select('id').single():await sb.from('jido_events').insert({...payload,created_by:session.user.id}).select('id').single();if(result.error)throw result.error;if(!result.data?.id)throw new Error('Supabase did not confirm the event save. Check administrator permissions and try again.');notice('Event published successfully. '+(payload.registration_open?(payload.scheduled_open_at&&new Date(payload.scheduled_open_at)>new Date()?'Applications are scheduled to open at '+new Date(payload.scheduled_open_at).toLocaleString()+'.':'Applications are open now.'):'Applications are closed.'));clearEditor();await loadEvents();}catch(err){notice(err.message||'Unable to save event.',true);}};
$('eventList').onclick=async e=>{const edit=e.target.dataset.edit,del=e.target.dataset.del,reg=e.target.dataset.reg;if(edit){const v=events.find(x=>x.id===edit);if(!v)return;activeEvent=v;$('eventId').value=v.id;$('eventTitle').value=v.title;$('eventSlug').value=v.slug;$('eventCategory').value=v.category;$('eventSummary').value=v.summary;$('eventDescription').value=v.description;$('eventDate').value=v.event_date?new Date(v.event_date).toISOString().slice(0,16):'';$('eventVenue').value=v.venue;$('eventRegistration').checked=v.registration_open;$('eventOpenAt').value=toLocalDateTimeInput(v.scheduled_open_at);$('eventFields').value=(v.form_fields||[]).map(x=>x.label).join(', ');$('editorTitle').textContent='Edit event';$('posterPreview').innerHTML=v.poster_path?'<img src="'+sb.storage.from('jido-event-assets').getPublicUrl(v.poster_path).data.publicUrl+'">':'';window.scrollTo({top:0,behavior:'smooth'});}if(del&&confirm('Delete this event permanently? Its linked registrations and uploaded event images will also be removed. This cannot be undone.')){
 try{
  const target=events.find(item=>item.id===del);
  const {data:deleted,error:deleteError}=await sb.from('jido_events').delete().eq('id',del).select('id').maybeSingle();
  if(deleteError)throw deleteError;
  if(!deleted?.id)throw new Error('Supabase did not confirm deletion. Check administrator permissions.');
  const assets=[target?.poster_path,...(target?.gallery_paths||[])].filter(Boolean);
  let message='Event deleted successfully.';
  if(assets.length){const {error:assetError}=await sb.storage.from('jido-event-assets').remove(assets);if(assetError)message+=' The event is gone, but some poster files could not be removed: '+assetError.message;}
  notice(message);
  await loadEvents();$('registrationList').innerHTML='Select an event to view registrations.';$('registrationList').dataset.event='';
 }catch(error){notice(error.message||'Event could not be deleted.',true);}
}if(reg)await loadRegistrations(reg);};
async function loadRegistrations(id){activeEvent=events.find(x=>x.id===id);const {data,error}=await sb.from('jido_event_registrations').select('*').eq('event_id',id).order('created_at',{ascending:false});if(error){notice(error.message,true);return;}const rows=data||[];activeRegistrations=rows;$('registrationCount').textContent=rows.length;$('registrationList').dataset.event=id;$('registrationList').innerHTML=rows.length?rows.map(r=>'<div class="registration-row"><strong>'+esc(r.full_name)+'</strong><small>'+esc(r.email)+' · '+new Date(r.created_at).toLocaleString()+'</small><small>'+esc(JSON.stringify(r.answers))+'</small></div>').join(''):'<div class="admin-empty">No registrations for this event yet.</div>'; }
function csvCell(value){
 const text=String(value??'');
 const safe=/^[\\s\\u0000-\\u001f]*[=+@-]/.test(text)?("'"+text):text;
 return '"'+safe.replace(/"/g,'""')+'"';
}
function csvFilename(value){
 return String(value||'event').normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'event';
}
$('exportCsv').onclick=()=>{
 const rows=activeRegistrations;
 if(!rows.length){notice('Choose an event with registrations before exporting.',true);return;}
 const fields=Array.isArray(activeEvent?.form_fields)?activeEvent.form_fields:[];
 const columns=[['Full Name',r=>r.full_name],['Email',r=>r.email],['Phone',r=>r.phone],['Submitted At',r=>new Date(r.created_at).toLocaleString()],...fields.filter(f=>f&&f.id&& !['full_name','name','phone','email'].includes(f.id)).map(f=>[f.label||f.id,r=>r.answers?.[f.id]??''])];
 const lines=[columns.map(([label])=>label),...rows.map(r=>columns.map(([,value])=>value(r)))];
 const csv='\\uFEFF'+lines.map(row=>row.map(csvCell).join(',')).join('\\r\\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='jido-'+csvFilename(activeEvent?.title)+'-registrations.csv';
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 notice('Excel-friendly CSV exported with separate columns for each registration field.');
};
$('signOut').onclick=async()=>{await sb.auth.signOut();location.href='auth.html';};boot();
