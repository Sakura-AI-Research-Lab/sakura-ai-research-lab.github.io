'use strict';
const pageLanguage = document.documentElement.lang === 'en' ? 'en' : 'zh';
try { localStorage.setItem('SakuraLabLanguage', pageLanguage); } catch {}
const swap = document.getElementById('study-switch');
const sections = [...document.querySelectorAll('article h2[id]')];
function syncSection() {
  // Follow the section being read, including after scrolling past an anchor.
  const section = sections.filter(h => h.getBoundingClientRect().top <= Math.max(90, innerHeight * .25)).pop();
  swap.hash = section ? '#' + section.id : '';
}
window.addEventListener('scroll', syncSection, {passive:true});
window.addEventListener('pageshow', syncSection);
window.addEventListener('hashchange', syncSection);
syncSection();
