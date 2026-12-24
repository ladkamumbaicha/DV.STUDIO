'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let message={};
 try{message=event.data?.json()||{}}catch{}
 const today=Number(message.today)||0,late=Number(message.late)||0;
 const description=[today?today+' due today':'',late?late+' overdue':''].filter(Boolean).join(' · ');
 const title=message.test?'DV Studio · Notifications on':'DV Studio · Payment reminder';
 const body=message.test?'This device can receive payment alerts.':(description?description+'. ':'')+'Open DV Studio to review unpaid balances.';
 event.waitUntil((async()=>{
  await self.registration.showNotification(title,{
   body,icon:'/icon-192.png',badge:'/badge.png',tag:message.test?'dv-test':'dv-due',
   data:{view:'alerts'},timestamp:Date.now()
  });
  if(!message.test&&self.navigator.setAppBadge)await self.navigator.setAppBadge(today+late).catch(()=>{});
 })())
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of tabs){
   const url=new URL(client.url);
   if(url.origin===self.location.origin&&['/','/index.html','/index'].includes(url.pathname)){
    await client.focus();client.postMessage({type:'dv-payment-alerts'});return
   }
  }
  await self.clients.openWindow('/?alerts=1')
 })())
});

