// The mailbox of the test environment: what the server would have sent by e-mail. Nothing leaves the environment.
const escape = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// Everybody with the phrase can open the mailbox, so the address is stored only in part.
export const maskAddress = address => String(address).replace(/^(.).*(@.*)$/, '$1…$2');

export const mailboxPage = mails => `<!doctype html><html lang="lv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Testa pastkaste</title>
<style>:root{color-scheme:light dark}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:light-dark(#f3f5f2,#0f1311);color:light-dark(#17201b,#e8eeea)}main{max-width:44rem;margin:0 auto;padding:2rem 1rem}
h1{font-size:1.5rem;margin:0 0 .25rem}h2{font-size:1rem;margin:0;overflow-wrap:anywhere}a{color:light-dark(#22613f,#8fd3ac)}article{margin:1rem 0;padding:1rem;border-radius:12px;background:light-dark(#fff,#1a201d);border:1px solid light-dark(#d5dcd6,#303a34)}
small{color:light-dark(#4e5b53,#a8b5ad)}pre{margin:.75rem 0 0;font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}</style></head>
<body><main><p><a href="/">Testa vides sākums</a></p><h1>Testa pastkaste</h1>
<p>E-pasta paziņojumi testa vidē uz īstu pastkasti neaiziet. Šeit redzamas pēdējās 100 vēstules, kuras serveris būtu nosūtījis, arī savienošanas kods.</p>
${mails.map(m => `<article><h2>${escape(m.subject)}</h2><small>${escape(m.to)} · <time datetime="${new Date(m.at).toISOString()}"></time></small><pre>${escape(m.body)}</pre></article>`).join('\n') || '<p>Vēstuļu vēl nav.</p>'}
</main><script>for (const t of document.querySelectorAll('time')) t.textContent = new Date(t.dateTime).toLocaleString('lv-LV')</script></body></html>`;
