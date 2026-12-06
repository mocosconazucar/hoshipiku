import { CONFIG, ADMIN } from './firebase-config.js';

const B = 'https://www.gstatic.com/firebasejs/10.14.1/';
const nube = { listo: false, esAdmin: false };
window.nube = nube;

if (CONFIG.apiKey && !CONFIG.apiKey.startsWith('PEGA')) {
  try {
    const [{ initializeApp }, A, S] = await Promise.all([
      import(B + 'firebase-app.js'),
      import(B + 'firebase-auth.js'),
      import(B + 'firebase-firestore.js')
    ]);
    const app = initializeApp(CONFIG), auth = A.getAuth(app), db = S.getFirestore(app);
    const col = S.collection(db, 'filtros');
    const anon = async () => { if (!auth.currentUser) await A.signInAnonymously(auth); return auth.currentUser; };

    A.onAuthStateChanged(auth, u => {
      const era = nube.esAdmin;
      nube.esAdmin = !!u && !u.isAnonymous && u.email === ADMIN;
      if (era !== nube.esAdmin) dispatchEvent(new Event('nube-auth'));
    });

    nube.listar = async () => {
      const qs = [S.getDocs(S.query(col, S.where('estado', '==', 'aprobado')))];
      if (nube.esAdmin) qs.push(S.getDocs(S.query(col, S.where('estado', '==', 'pendiente'))));
      const out = [];
      (await Promise.all(qs)).forEach(r => r.forEach(d => {
        const x = d.data();
        out.push({ ...x, id: d.id, creado: x.creado?.toMillis?.() || 0 });
      }));
      out.sort((a, b) => (a.estado === 'pendiente' ? 0 : 1) - (b.estado === 'pendiente' ? 0 : 1) || b.creado - a.creado);
      return out;
    };

    nube.imgs = async id => {
      const o = {};
      (await S.getDocs(S.collection(db, 'filtros', id, 'imgs'))).forEach(d => o[d.id] = d.data().d);
      return o;
    };

    nube.subir = async (f, perfil, desc = '') => {
      const u = await anon(), R = window.reducir, id = S.doc(col).id, imgs = {};
      const poses = f.poses.slice(0, 4);
      for (let i = 0; i < poses.length; i++) imgs['p' + i] = await R(poses[i], 640, 'webp', .85);
      let fondo = f.fondo;
      if (fondo.startsWith('data:')) { imgs.f = await R(fondo, 640, 'jpeg', .8); fondo = 'img'; }
      const propias = (f.decos || []).filter(d => d.startsWith('data:')).slice(0, 6);
      for (let i = 0; i < propias.length; i++) imgs['d' + i] = await R(propias[i], 480, 'webp', .85);
      const thumb = await R(poses[0], 300, 'webp', .8, false, 200000);
      const b = S.writeBatch(db);
      b.set(S.doc(db, 'filtros', id), {
        nombre: f.nombre.slice(0, 30), desc: String(desc || '').slice(0, 140), color: f.color, frase: (f.frase || '').slice(0, 12), fondo,
        estado: 'pendiente', uid: u.uid, autor: { nombre: perfil.nombre, foto: perfil.foto },
        thumb, npos: poses.length, ndec: propias.length, creado: S.serverTimestamp()
      });
      for (const k in imgs) b.set(S.doc(db, 'filtros', id, 'imgs', k), { d: imgs[k] });
      await b.commit();
    };

    nube.entrar = async (email, pass) => {
      const c = await A.signInWithEmailAndPassword(auth, email, pass);
      if (c.user.email !== ADMIN) { await A.signOut(auth); throw new Error('Ese correo no es el administrador'); }
    };
    nube.salir = () => A.signOut(auth);
    nube.aprobar = id => S.updateDoc(S.doc(db, 'filtros', id), { estado: 'aprobado' });
    nube.borrar = async id => {
      const im = await S.getDocs(S.collection(db, 'filtros', id, 'imgs'));
      const b = S.writeBatch(db);
      im.forEach(d => b.delete(d.ref));
      b.delete(S.doc(db, 'filtros', id));
      await b.commit();
    };
    nube.listo = true;
  } catch (e) { console.error('Firebase no pudo iniciar', e); }
}
dispatchEvent(new Event('nube-auth'));
