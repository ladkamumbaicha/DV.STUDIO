const button=document.getElementById('copy');
button.onclick=async()=>{
 const el=document.getElementById('id');
 try{await navigator.clipboard.writeText(el.textContent);button.textContent='UPI ID copied'}
 catch{const range=document.createRange();range.selectNodeContents(el);const selected=getSelection();selected.removeAllRanges();selected.addRange(range);button.textContent='Select Copy on your device'}
};
