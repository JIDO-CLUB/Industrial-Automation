(() => {
  const SUPABASE_URL = "https://uinvowtypvcscnbmpfct.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpbnZvd3R5cHZjc2NuYm1wZmN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMTMxMDgsImV4cCI6MjA5Mjc4OTEwOH0.eYwnLWfnas3fu5wVP98ARjNoAfGfK2HnFjZmN-oud8E";
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const $ = id => document.getElementById(id);
  const signupForm=$('signupForm'), loginForm=$('loginForm'), otpForm=$('otpForm');
  const message=$('accountMessage'), profile=$('profilePanel');
  let flow='signup', pendingEmail='', pendingProfile={};

  const collegeEmailPattern=/^bl\.[a-z]{2}\.u4[a-z]{3}[0-9]{5}@bl\.students\.amrita\.edu$/i;
  function showMessage(text,type=''){message.textContent=text;message.className='account-message '+type;}
  function switchMode(mode){
    flow=mode; $('signupTab').classList.toggle('active',mode==='signup'); $('loginTab').classList.toggle('active',mode==='login');
    signupForm.hidden=mode!=='signup'; loginForm.hidden=mode!=='login'; otpForm.hidden=true; profile.hidden=true;
    $('accountTitle').textContent=mode==='signup'?'Create your student account':'Welcome back';
    $('accountSubtitle').textContent=mode==='signup'?'Use your official Amrita student email to get started.':'Log in with your registered Amrita student email.';
    showMessage('');
  }
  $('signupTab').addEventListener('click',()=>switchMode('signup'));
  $('loginTab').addEventListener('click',()=>switchMode('login'));

  async function requestOtp(email, metadata, shouldCreateUser){
    pendingEmail=email; pendingProfile=metadata||{};
    const {error}=await client.auth.signInWithOtp({
      email,
      options:{shouldCreateUser, data:metadata||{}}
    });
    if(error) throw error;
    signupForm.hidden=true;loginForm.hidden=true;otpForm.hidden=false;
    $('otpHint').textContent='A six-digit verification code has been requested for '+email+'. Enter it below to finish.';
    showMessage('Verification code requested. Check your inbox and spam folder.','success');
    $('otpCode').focus();
  }
  signupForm.addEventListener('submit',async e=>{
    e.preventDefault(); const email=$('signupEmail').value.trim().toLowerCase();
    if(!collegeEmailPattern.test(email)){showMessage('Enter a valid Amrita student email in the required format.','error');return;}
    const dob=$('dob').value;
    if(!dob||new Date(dob)>=new Date()){showMessage('Enter a valid date of birth.','error');return;}
    const button=$('signupSubmit');button.disabled=true;button.textContent='Sending code…';
    try{
      const {data,error}=await client.auth.getUser();
      if(error&&error.status!==400) throw error;
      await requestOtp(email,{full_name:$('fullName').value.trim(),date_of_birth:dob,phone:$('phone').value.trim()},true);
    }catch(err){showMessage(err.message||'Could not request verification code.','error');}
    finally{button.disabled=false;button.textContent='Send verification code';}
  });
  loginForm.addEventListener('submit',async e=>{
    e.preventDefault();const email=$('loginEmail').value.trim().toLowerCase();
    if(!collegeEmailPattern.test(email)){showMessage('Enter your registered Amrita student email.','error');return;}
    const button=$('loginSubmit');button.disabled=true;button.textContent='Sending code…';
    try{await requestOtp(email,{},false);}catch(err){showMessage(err.message||'Could not request login code.','error');}
    finally{button.disabled=false;button.textContent='Send login code';}
  });
  otpForm.addEventListener('submit',async e=>{
    e.preventDefault();const token=$('otpCode').value.trim();
    if(!/^\d{6}$/.test(token)){showMessage('Enter the six-digit code.','error');return;}
    const button=$('verifySubmit');button.disabled=true;button.textContent='Verifying…';
    try{
      const {data,error}=await client.auth.verifyOtp({email:pendingEmail,token,type:'email'});
      if(error) throw error;
      if(!data.session) throw new Error('Verification did not create a session. Please request a new code.');
      showProfile(data.user);
    }catch(err){showMessage(err.message||'OTP verification failed.','error');}
    finally{button.disabled=false;button.textContent='Verify and continue';}
  });
  $('backToEmail').addEventListener('click',()=>{otpForm.hidden=true;if(flow==='signup')signupForm.hidden=false;else loginForm.hidden=false;showMessage('');});
  $('signOutBtn').addEventListener('click',async()=>{const {error}=await client.auth.signOut();if(error){showMessage(error.message,'error');return;}switchMode('login');});
  function showProfile(user){
    signupForm.hidden=true;loginForm.hidden=true;otpForm.hidden=true;profile.hidden=false;
    const meta=user.user_metadata||{};
    $('profileName').textContent='Welcome, '+(meta.full_name||'JIDO student');
    $('profileEmail').textContent=user.email||'';
    $('profilePhone').textContent=meta.phone?'Phone: '+meta.phone:'';
    $('accountTitle').textContent='Your JIDO account';$('accountSubtitle').textContent='You are signed in with your verified college email.';
    showMessage('Your email has been verified and you are signed in.','success');
  }
  client.auth.getSession().then(({data,error})=>{if(!error&&data.session)showProfile(data.session.user);});
  client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'&&session)showProfile(session.user);});
})();