if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
      .then(reg=>reg.update().catch(()=>{}))
      .catch(error=>console.warn('Coach offline setup unavailable',error));
  });
}