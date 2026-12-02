(function(){var T={el:['Η εφαρμογή δεν ξεκίνησε. Όσα γράψατε δεν σβήνονται.','Επιδιόρθωση'],tr:['Uygulama açılmadı. Yazdıklarınız silinmez.','Onar'],en:['The app did not start. What you wrote is not deleted.','Repair']};
window.__aloniBootFail=function(){var a=document.getElementById('app'),l=T[navigator.language.slice(0,2)]||T.el,b;if(!a||!a.querySelector('.splash'))return;
a.style.cssText='font:18px system-ui;text-align:center;padding:24px';a.innerHTML='<p>'+l[0]+'</p><button>'+l[1]+'</button>';b=a.lastChild;b.style.minHeight='48px';
b.onclick=async function(){try{for(var r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(var k of await caches.keys())await caches.delete(k)}catch(e){}location.reload()}};
setTimeout(__aloniBootFail,1e4)})();
