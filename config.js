// Site settings. Edit this file to change who gets students' questions. See README.md.
window.PB_CONFIG={
  // Where students' Ask admin questions go when the site runs on its own web address
  // (GitHub Pages now, your own domain later).

  // 1. Phone notifications through ntfy (free, no account). Install the ntfy app and
  //    subscribe to this exact topic name. Each question arrives as a notification.
  //    Anyone who knows the topic name can read it, so keep it long and random.
  notifyTopic:'study-admin-4d178a37105607ee',

  // 2. Optional: questions by email through Formspree (free plan, needs a sign-up).
  //    Make a form at formspree.io with your email, then paste the form's ID here,
  //    for example 'xayzbcde'. Questions then come to your inbox, and you can reply to the student.
  formspreeId:'',

  // Shown to students as a fallback if 1 and 2 are both empty.
  adminEmail:'jsurvey758@gmail.com',

  // The reply time promised to students, in hours.
  replyHours:24,

  // Student accounts, admin statistics and admin question edits on GitHub Pages or
  // your own domain, through Supabase (free plan). Follow SUPABASE-SETUP.md, then paste
  // your project's URL and anon public key here. Leave them empty and the site works
  // without accounts, saving progress in each student's browser.
  // The anon key is meant to be public; your data is protected by the rules in supabase-setup.sql.
  supabaseUrl:'https://ntlgplcywlwpbfikalwt.supabase.co',
  supabaseAnonKey:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im50bGdwbGN5d2x3cGJmaWthbHd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MzE2ODMsImV4cCI6MjExMzIwNzY4M30.AHuSGLLaEDhKJyME3-uUBDQL8RrMCsOjh0HBnrEsY3s',

  // true: students must sign in before they can use the site.
  // false: signing in is optional, but recommended so progress is never lost.
  requireSignIn:false,

  // true: the paid files (questions, videos, exam PDFs) come from the private "course" storage area in
  // Supabase, so only paying students and the admin can download them. See step 7 of SUPABASE-SETUP.md.
  // Only turn this on after you have uploaded the private course files there.
  privateContent:false,
  contentBucket:'course'
};
