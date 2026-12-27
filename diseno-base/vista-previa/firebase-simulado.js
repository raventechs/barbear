/* BarbeAR · Vista previa con datos de ejemplo.
   Reemplaza a Firebase SOLO en esta carpeta: todo queda en la memoria de la página,
   no se conecta a ninguna base de datos y no lee ni escribe datos reales.
   Al recargar la página vuelve a empezar. */
(function(){
  var store = {};               // ruta de colección -> { id: datos }
  var listeners = [];           // { colPath, filtros, cb }
  var seq = 0;
  function nid(){ seq++; return 'ej' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2,6); }
  function clone(o){ return o === undefined ? undefined : JSON.parse(JSON.stringify(o, function(k,v){ return (v && v.__ts) ? {__ts:v.__ts} : v; })); }
  function rev(o){ if(o && typeof o === 'object'){ if(o.__ts) return mkTs(o.__ts); for(var k in o) o[k]=rev(o[k]); } return o; }
  function mkTs(ms){ return { __ts: ms, valueOf:function(){return ms;}, toMillis:function(){return ms;}, toDate:function(){return new Date(ms);}, seconds: Math.floor(ms/1000) }; }
  function colData(p){ return store[p] || (store[p] = {}); }
  function aplicarSpecial(base, datos){
    var out = base || {};
    Object.keys(datos).forEach(function(k){
      var v = datos[k];
      if (v && v.__inc !== undefined){ out[k] = (Number(out[k])||0) + v.__inc; }
      else if (v && v.__server){ out[k] = mkTs(Date.now()); }
      else if (v && typeof v === 'object' && !Array.isArray(v) && !v.__ts && out[k] && typeof out[k]==='object'){ out[k] = aplicarSpecial(out[k], v); }
      else out[k] = v;
    });
    return out;
  }
  function notificar(colPath){ listeners.forEach(function(l){ if(l.colPath===colPath) setTimeout(function(){ l.cb(snapDe(l.q)); },0); }); }
  function docSnap(colPath, id){ var d = colData(colPath)[id]; return { id:id, exists: d!==undefined, data:function(){ return d===undefined?undefined:rev(clone(d)); }, ref: new DocRef(colPath, id) }; }
  function snapDe(q){
    var c = colData(q.colPath), docs = [];
    Object.keys(c).forEach(function(id){
      var d = c[id], ok = q.filtros.every(function(f){ var v=d[f[0]]; if(f[1]==='==') return v===f[2]; if(f[1]==='>=') return v>=f[2]; if(f[1]==='<=') return v<=f[2]; if(f[1]==='<') return v<f[2]; if(f[1]==='>') return v>f[2]; return true; });
      if(ok) docs.push(docSnap(q.colPath, id));
    });
    if (q.lim) docs = docs.slice(0, q.lim);
    return { docs: docs, size: docs.length, empty: !docs.length, forEach:function(fn){ docs.forEach(fn); } };
  }
  function DocRef(colPath, id){ this.colPath=colPath; this.id=id; this.path=colPath+'/'+id; }
  DocRef.prototype.get = function(){ return Promise.resolve(docSnap(this.colPath, this.id)); };
  DocRef.prototype.set = function(datos, opt){ var c=colData(this.colPath); c[this.id] = aplicarSpecial((opt&&opt.merge)?c[this.id]:{}, datos); notificar(this.colPath); return Promise.resolve(); };
  DocRef.prototype.update = function(datos){ var c=colData(this.colPath); c[this.id] = aplicarSpecial(c[this.id]||{}, datos); notificar(this.colPath); return Promise.resolve(); };
  DocRef.prototype.delete = function(){ delete colData(this.colPath)[this.id]; notificar(this.colPath); return Promise.resolve(); };
  DocRef.prototype.collection = function(n){ return new ColRef(this.path + '/' + n); };
  DocRef.prototype.onSnapshot = function(cb){ var self=this; setTimeout(function(){ cb(docSnap(self.colPath,self.id)); },0); return function(){}; };
  function Query(colPath, filtros, lim){ this.colPath=colPath; this.filtros=filtros||[]; this.lim=lim; }
  Query.prototype.where = function(a,op,b){ return new Query(this.colPath, this.filtros.concat([[a,op,b]]), this.lim); };
  Query.prototype.orderBy = function(){ return this; };
  Query.prototype.limit = function(n){ return new Query(this.colPath, this.filtros, n); };
  Query.prototype.get = function(){ return Promise.resolve(snapDe(this)); };
  Query.prototype.onSnapshot = function(cb){ var q=this, l={colPath:q.colPath,q:q,cb:cb}; listeners.push(l); setTimeout(function(){ cb(snapDe(q)); },0); return function(){ listeners.splice(listeners.indexOf(l),1); }; };
  function ColRef(path){ Query.call(this, path, [], 0); this.path=path; }
  ColRef.prototype = Object.create(Query.prototype);
  ColRef.prototype.doc = function(id){ return new DocRef(this.path, id || nid()); };
  ColRef.prototype.add = function(datos){ var r=this.doc(); return r.set(datos).then(function(){ return r; }); };
  var db = {
    collection: function(n){ return new ColRef(n); },
    batch: function(){ var ops=[]; return { set:function(r,d,o){ops.push(function(){return r.set(d,o);}); return this;}, update:function(r,d){ops.push(function(){return r.update(d);}); return this;}, delete:function(r){ops.push(function(){return r.delete();}); return this;}, commit:function(){ ops.forEach(function(f){f();}); return Promise.resolve(); } }; },
    enablePersistence: function(){ return Promise.resolve(); }
  };
  var SIN = /[?&]login=0/.test(location.search);
  var USER = { uid:'demoBarberia1', email:'barberia.elfaro@gmail.com', displayName:'Barbería El Faro', isAnonymous:false, emailVerified:true, metadata:{ creationTime: 'Mon, 01 Sep 2025 10:00:00 GMT' }, providerData:[] };
  var authCbs = [], actual = SIN ? null : USER;
  var auth = {
    get currentUser(){ return actual; },
    onAuthStateChanged: function(cb){ authCbs.push(cb); setTimeout(function(){ cb(actual); }, 300); return function(){}; },
    signOut: function(){ actual=null; authCbs.forEach(function(cb){cb(null);}); return Promise.resolve(); },
    signInWithEmailAndPassword: function(){ return Promise.reject(new Error('Vista previa: no se ingresa')); },
    createUserWithEmailAndPassword: function(){ return Promise.reject(new Error('Vista previa: no se ingresa')); },
    signInWithPopup: function(){ return Promise.reject(new Error('Vista previa: no se ingresa')); },
    signInWithRedirect: function(){ return Promise.reject(new Error('Vista previa: no se ingresa')); },
    getRedirectResult: function(){ return Promise.resolve({user:null}); },
    signInAnonymously: function(){ return Promise.reject(new Error('No disponible en la vista previa')); },
    setPersistence: function(){ return Promise.resolve(); }
  };
  function GoogleAuthProvider(){} GoogleAuthProvider.prototype.setCustomParameters=function(){}; GoogleAuthProvider.prototype.addScope=function(){};
  var app = { auth:function(){return auth;}, firestore:function(){return db;}, options:{} };
  db.settings=function(){}; db.enableNetwork=function(){return Promise.resolve();}; db.disableNetwork=function(){return Promise.resolve();};
  var firestoreFn = function(){ return db; };
  firestoreFn.FieldValue = { serverTimestamp:function(){return {__server:true};}, increment:function(n){return {__inc:n};}, delete:function(){return undefined;}, arrayUnion:function(){return [];} };
  firestoreFn.Timestamp = { fromMillis:mkTs, fromDate:function(d){return mkTs(d.getTime());}, now:function(){return mkTs(Date.now());} };
  var authFn = function(){ return auth; }; authFn.GoogleAuthProvider = GoogleAuthProvider; authFn.Auth = { Persistence:{ LOCAL:'local' } };
  window.firebase = { initializeApp:function(){ return app; }, app:function(){return app;}, apps:[app], auth:authFn, firestore:firestoreFn };


  /* Datos de ejemplo inventados: una barbería con ventas de la semana */
  var base = 'negocios/' + USER.uid;
  colData('clientes')[USER.email] = { email:USER.email, nombre:'Barbería El Faro', plan:'pro', activo:true, features:{gastos:true,ticket:true,proveedores:false}, limiteSucursales:1, limiteBarberos:0, demoHasta:null, uid:USER.uid };
  colData('negocios')[USER.uid] = { nombre:'Barbería El Faro', limiteSucursales:1, seedHecho:true };
  colData(base + '/barberos').b1 = { nombre:'Lucas', activo:true, orden:1 };
  colData(base + '/barberos').b2 = { nombre:'Nahuel', activo:true, orden:2 };
  var cat = [['Corte clásico','Peluquería',14000],['Corte con degradé/fade','Peluquería',16000],['Corte niño (hasta 12)','Peluquería',10000],['Perfilado de barba','Barbería',10000],['Afeitado a navaja','Barbería',12000],['Corte + barba','Barbería',24000],['Pomada para peinar','Insumos',9000],['Aceite para barba','Insumos',8500],['Cera mate (matte)','Insumos',11000]];
  cat.forEach(function(c,i){ colData(base + '/productos')['p'+i] = { nombre:c[0], categoria:c[1], tamanos:[{nombre:c[1]==='Insumos'?'Unidad':'Servicio', precio:c[2]}], orden:i }; });
  var hoy = new Date(); var dias = [5,4,3,2,1,0];
  var n = 0, metodos=['efectivo','efectivo','mercadopago','debito','transferencia'];
  dias.forEach(function(d){
    var cant = d===0 ? 6 : 4 + (d % 3);
    for (var j=0;j<cant;j++){
      var c = cat[(n*7+j*3) % cat.length], f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()-d, 9 + j, 10 + (n%5)*9);
      if (d===0 && f > hoy) f = new Date(hoy.getTime() - (cant-j)*25*60000);
      colData(base + '/ventas')['v'+(n++)] = { items:[{nombre:c[0],tamano:'Servicio',precio:c[2],cantidad:1}], total:c[2], metodo:metodos[n%metodos.length], barbero:(n%2?'Lucas':'Nahuel'), fechaDia:f.toISOString().slice(0,10), fecha:mkTs(f.getTime()), fechaLocal:f.toISOString() };
    }
  });
  colData(base + '/gastos').g1 = { desc:'Navajas descartables', categoria:'Insumos', monto:12500, fecha:mkTs(hoy.getTime()-3*3600000), fechaDia:hoy.toISOString().slice(0,10) };
  colData(base + '/gastos').g2 = { desc:'Luz', categoria:'Servicios', monto:38000, fecha:mkTs(hoy.getTime()-26*3600000), fechaDia:hoy.toISOString().slice(0,10) };
  window.__barbearVistaPrevia = true;
})();
