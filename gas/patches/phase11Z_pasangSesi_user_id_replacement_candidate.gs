/**
 * Full replacement candidate for pasangSesi_ in the GAS staging copy.
 * Only adds a server-side immutable userId when the verified login result
 * already contains idUser. It never fabricates IDs for bootstrap identities.
 * Preview and Exambro session constructors remain unchanged and unverified.
 * Replace the existing function; do not append a duplicate definition.
 */
function pasangSesi_(idSekolah, hasil) {
  var u = hasil.userInfo;
  var role = hasil.redirectPortal === 'admin' ? 'Admin Sekolah' : u.role;
  var wajib = !!u.wajibGantiKredensial && role !== 'Super Admin';
  var sesi = { idSekolah: idSekolah, role: role, nama: u.nama, username: u.username, tugas: u.tugas, rowIndex: u.rowIndex || 0, userId: u.idUser ? String(u.idUser).trim() : '', kunciBawaan: u.kunciBawaan || '', wajibGanti: wajib };
  u.token = buatSesi_(sesi);
  delete u.kunciBawaan;
  if (!wajib) hasil.bundelAwal = bundelSetelahLogin_(idSekolah, sesi);
}
