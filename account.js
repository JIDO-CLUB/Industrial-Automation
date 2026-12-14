(() => {
  "use strict";
  const SUPABASE_URL = "https://uinvowtypvcscnbmpfct.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpbnZvd3R5cHZjc2NuYm1wZmN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMTMxMDgsImV4cCI6MjA5Mjc4OTEwOH0.eYwnLWfnas3fu5wVP98ARjNoAfGfK2HnFjZmN-oud8E";
  const MAILER_URL = SUPABASE_URL + "/functions/v1/jido-mailer";
  const ADMIN_EMAIL = "jido@blr.amrita.edu";
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const $ = (id) => document.getElementById(id);
  let mode = "signup";

  function showMessage(text, type) {
    $("accountMessage").textContent = text || "";
    $("accountMessage").className = "account-message" + (type ? " " + type : "");
  }
  function setMode(nextMode) {
    mode = nextMode;
    $("signupFields").hidden = mode !== "signup";
    $("fullName").required = mode === "signup";
    $("dob").required = mode === "signup";
    $("phone").required = mode === "signup";
    $("accountPassword").autocomplete = mode === "signup" ? "new-password" : "current-password";
    $("signupTab").className = mode === "signup" ? "btn btn-primary" : "btn btn-secondary";
    $("loginTab").className = mode === "login" ? "btn btn-primary" : "btn btn-secondary";
    $("sendOtp").textContent = mode === "signup" ? "Create account" : "Log in";
    showMessage("");
  }
  function validEmail(email) {
    const normalized = email.trim().toLowerCase();
    if (normalized === ADMIN_EMAIL) return mode === "login";
    return /^[a-z0-9._%+-]+@bl\.students\.amrita\.edu$/i.test(normalized);
  }
  function validDob(value) {
    if (!value) return false;
    const date = new Date(value + "T00:00:00");
    return !Number.isNaN(date.getTime()) && date <= new Date();
  }

  async function callMailer(action, values) {
    const { data: { session } } = await client.auth.getSession();
    const response = await fetch(MAILER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_ANON_KEY,
        ...(session?.access_token ? { "Authorization": "Bearer " + session.access_token } : {})
      },
      body: JSON.stringify({ action, ...(values || {}) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Email notification could not be sent.");
    return result;
  }
  async function sendAccountNotification(eventType) {
    try {
      await callMailer("account-notification", { event: eventType });
      return true;
    } catch (error) {
      console.error("Account email notification failed:", error);
      return false;
    }
  }

  $("signupTab").addEventListener("click", () => setMode("signup"));
  $("loginTab").addEventListener("click", () => setMode("login"));

  $("accountForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("collegeEmail").value.trim().toLowerCase();
    const password = $("accountPassword").value;
    if (!validEmail(email)) {
      showMessage("Use your Amrita Bengaluru student email ending in @bl.students.amrita.edu.", "error");
      return;
    }
    if (email === ADMIN_EMAIL && mode !== "login") {
      showMessage("The JIDO administrator account can log in, but student signups must use an Amrita Bengaluru student email.", "error");
      return;
    }
    if (password.length < 8) {
      showMessage("Use a password with at least 8 characters.", "error");
      return;
    }
    const metadata = {};
    if (mode === "signup") {
      const name = $("fullName").value.trim();
      const dob = $("dob").value;
      const phone = $("phone").value.trim();
      if (!name || !validDob(dob) || !/^[0-9]{10}$/.test(phone)) {
        showMessage("Enter your full name, a valid date of birth and a 10-digit phone number.", "error");
        return;
      }
      Object.assign(metadata, { full_name: name, date_of_birth: dob, phone });
    }
    const button = $("sendOtp");
    button.disabled = true;
    showMessage(mode === "signup" ? "Creating your account…" : "Logging in…");
    try {
      let data, error;
      if (mode === "signup") {
        ({ data, error } = await client.auth.signUp({ email, password, options: { data: metadata } }));
      } else {
        ({ data, error } = await client.auth.signInWithPassword({ email, password }));
      }
      if (error) throw error;
      if (!data.session) {
        showMessage("Your account has been created. Check your university inbox for the JIDO confirmation email and open its confirmation link. You can log in after confirming your email.", "success");
        $("accountPassword").value = "";
        return;
      }
      $("accountForm").hidden = true;
      const notified = await sendAccountNotification(mode);
      await renderSession(data.session);
      showMessage(
        mode === "signup"
          ? (notified ? "Your JIDO account is ready. A signup confirmation email has been sent." : "Your account is ready, but the signup email could not be sent. You can still use your account.")
          : (notified ? "You are logged in. A login notification email has been sent." : "You are logged in, but the login notification email could not be sent."),
        notified ? "success" : "error"
      );
      $("accountPassword").value = "";
    } catch (error) {
      showMessage(error.message || "Authentication failed. Please try again.", "error");
    } finally {
      button.disabled = false;
    }
  });

  $("signOut").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) { showMessage(error.message, "error"); return; }
    $("signedInPanel").hidden = true;
    $("adminTemplatePanel").hidden = true;
    $("accountForm").hidden = false;
    setMode("login");
    showMessage("You have been logged out.", "success");
  });

  async function loadTemplate() {
    try {
      const result = await callMailer("get-template");
      $("templateSubject").value = result.subject || "";
      $("templateBody").value = result.body || "";
    } catch (error) {
      $("templateMessage").textContent = error.message;
      $("templateMessage").className = "account-message error";
    }
  }
  $("templateForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("templateForm").querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await callMailer("save-template", {
        subject: $("templateSubject").value.trim(),
        body: $("templateBody").value.trim()
      });
      $("templateMessage").textContent = "Confirmation email message saved.";
      $("templateMessage").className = "account-message success";
    } catch (error) {
      $("templateMessage").textContent = error.message;
      $("templateMessage").className = "account-message error";
    } finally {
      button.disabled = false;
    }
  });

  async function renderSession(session) {
    if (!session?.user) return;
    const user = session.user;
    $("signedInPanel").hidden = false;
    $("signedInDetails").textContent = (user.user_metadata?.full_name || user.email) + " · " + user.email;
    $("accountForm").hidden = true;
    $("verifyForm").hidden = true;
    if (user.email?.toLowerCase() === ADMIN_EMAIL) {
      $("adminTemplatePanel").hidden = false;
      await loadTemplate();
    } else {
      $("adminTemplatePanel").hidden = true;
    }
  }
  client.auth.onAuthStateChange((_event, session) => {
    if (session?.user) renderSession(session);
    else {
      $("signedInPanel").hidden = true;
      $("adminTemplatePanel").hidden = true;
    }
  });
  client.auth.getSession().then(({ data }) => {
    if (data.session) renderSession(data.session);
  });
  setMode("signup");
})();