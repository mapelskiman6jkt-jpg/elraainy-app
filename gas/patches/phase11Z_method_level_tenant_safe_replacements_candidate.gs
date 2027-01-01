/**
 * EL-RAAINY Phase 11Z — method-level row ownership replacements.
 *
 * IMPORTANT: This is a staging patch candidate, NOT an install-by-append file.
 * Replace the existing function bodies with the matching implementations
 * below only after reviewing the real staging audit and testing in a copy.
 * Do not paste alongside the old definitions and assume duplicate-name order.
 *
 * Dependencies: existing wajibIzin_(), getSheetToleran(), and Patch A helpers
 * elrSecRequireTenantId_(), elrSecAssertPayloadTenant_().
 */

function elrSecRequireActiveTenantForPatchB_(requestedTenantId) {
  var sesi = ELR_SESI_AKTIF_;
  if (!sesi || typeof sesi !== 'object') throw new Error('SESSION_REQUIRED: sesi aktif tidak tersedia.');
  var sessionTenant = elrSecRequireTenantId_(sesi.idSekolah, 'tenant sesi');
  var activeTenant = elrSecRequireTenantId_(ELR_SEKOLAH_AKTIF_, 'tenant aktif');
  var requestedTenant = elrSecRequireTenantId_(requestedTenantId, 'tenant argumen');
  if (sessionTenant !== activeTenant || sessionTenant !== requestedTenant) {
    throw new Error('TENANT_MISMATCH: tenant fungsi tidak sesuai sesi aktif.');
  }
  return sessionTenant;
}

function elrSecRowMatchesTenantPatchB_(row, tenant, tenantColumnIndex) {
  if (!row || row.length <= tenantColumnIndex) return false;
  var raw = row[tenantColumnIndex];
  if (raw === null || raw === undefined || String(raw).trim() === '') return false;
  try { return elrSecRequireTenantId_(raw, 'tenant baris') === tenant; }
  catch (e) { return false; }
}

/** Replacement for elrSecOverrideMapelGetJawabanEsaiUntukReview_. */
function elrSecOverrideMapelGetJawabanEsaiUntukReview_(idSekolah, filterKelas, filterKategori, semester) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  var sJwb = getSheetToleran('jawaban_ujian_siswa');
  if (sJwb.getLastRow() <= 1) return [];
  var d = sJwb.getDataRange().getValues();
  var nowMs = new Date().getTime(), tujuhHariMs = 7 * 24 * 60 * 60 * 1000;
  var out = [], semUjian = semester ? petaSemesterUjian_() : {}, paketReview = {};
  for (var i = d.length - 1; i >= 1; i--) {
    if (!d[i][0] || !elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) continue;
    if (semester && !semesterCocok_(semUjian[String(d[i][15] || '')], semester)) continue;
    var kls = String(d[i][4] || '').trim(), kat = String(d[i][6] || 'PH').trim();
    if (filterKelas && filterKelas !== 'SEMUA' && kls.toLowerCase() !== String(filterKelas).toLowerCase()) continue;
    if (filterKategori && filterKategori !== 'SEMUA' && (' ' + kat.toUpperCase() + ' ').indexOf(' ' + String(filterKategori).toUpperCase() + ' ') === -1) continue;
    var teksJwb = String(d[i][8] || ''), urlFoto = String(d[i][9] || '-');
    var pelanggaranAntiCheat = Number(d[i][10] || 0), nilaiAiRaw = Number(d[i][11] || 0), nilaiOvRaw = Number(d[i][12] || 0);
    var noSoal = String(d[i][13] || 'Essay/Smart Essay'), tsMs = Number(d[i][14] || nowMs);
    var masihDalam7Hari = (nowMs - tsMs) <= tujuhHariMs, nilaiAiHitung = nilaiAiRaw;
    var menungguGuru = nilaiAiRaw <= 0 && nilaiOvRaw <= 0 && pelanggaranAntiCheat <= 0 && teksJwb.indexOf('[PG OTOMATIS') !== 0;
    var idPaket = String(d[i][15] || '');
    if (!(idPaket in paketReview)) paketReview[idPaket] = butirUraianPaket_(idPaket);
    var cekSimpan = {};
    try { cekSimpan = JSON.parse(String(d[i][16] || '{}')) || {}; } catch (eCek) {}
    out.push({
      butirUraian: jawabanPerSoal_(paketReview[idPaket], teksJwb), cekPerSoal: cekSimpan,
      rowIndex: i + 1, idJawaban: String(d[i][0]), waktu: String(d[i][2] || '-'),
      namaSiswa: String(d[i][3] || '-'), kelas: kls, mapel: String(d[i][5] || '-'),
      kategori: kat, isRemedial: String(d[i][7] || 'TIDAK'), teksJawaban: teksJwb,
      urlFotoJawaban: urlFoto, pelanggaranAntiCheat: pelanggaranAntiCheat,
      nilaiAi: nilaiAiHitung, nilaiOverride: nilaiOvRaw, menungguDinilai: menungguGuru,
      nomorSoal: noSoal, masihDalam7Hari: masihDalam7Hari,
      infoFoto: idBerkasDrive_(urlFoto)
        ? (Number(d[i][14] || 0) ? ((!masihDalam7Hari ? 'Lewat 7 hari, dihapus pada jadwal berikutnya' : 'Dihapus otomatis setelah ' + Utilities.formatDate(new Date(tsMs + tujuhHariMs), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm')) + (teksJwb.indexOf('[MENUNGGU DINILAI GURU') === 0 && !(nilaiOvRaw > 0) ? ' (ditahan sampai dinilai)' : '')) : '')
        : (urlFoto.indexOf('FOTO DIBERSIHKAN') === 0 ? urlFoto : '')
    });
  }
  return out;
}

/** Replacement for elrSecOverrideMapelSimpanReviewNilaiEsai_. */
function elrSecOverrideMapelSimpanReviewNilaiEsai_(idSekolah, payload) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  payload = payload && typeof payload === 'object' ? payload : {};
  elrSecAssertPayloadTenant_(payload, tenant);
  var sJwb = getSheetToleran('jawaban_ujian_siswa'), d = sJwb.getDataRange().getValues();
  var wantedId = String(payload.idJawaban || '').trim(), asal = null, barisJwb = 0;
  if (!wantedId) return { status: 'error', message: 'ID jawaban tidak valid.' };
  for (var i = 1; i < d.length; i++) {
    if (String(d[i][0] || '').trim() !== wantedId || !elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) continue;
    if (asal) return { status: 'error', message: 'ID jawaban ganda pada sekolah ini. Perlu verifikasi administrator.' };
    asal = d[i]; barisJwb = i + 1;
  }
  if (!asal) return { status: 'error', message: 'Jawaban siswa tidak ditemukan pada sekolah aktif.' };
  var ovVal = Math.max(0, Math.min(Number(payload.nilaiOverride || 0), 98));
  var aiVal = Number(asal[11] || 0), namaTarget = String(asal[3] || payload.namaSiswa || '').trim();
  var nilaiFinal = Math.min(ovVal > 0 ? ovVal : aiVal, 98);
  if (nilaiFinal <= 0) return { status: 'error', message: 'Belum ada nilai. Isi nilai guru terlebih dahulu.' };
  sJwb.getRange(barisJwb, 13).setValue(ovVal);
  if (payload.cekPerSoal && typeof payload.cekPerSoal === 'object') {
    var cekBersih = {};
    Object.keys(payload.cekPerSoal).slice(0, 50).forEach(function(k) {
      if (/^\d{1,2}$/.test(k) && /^(BENAR|SALAH)$/.test(String(payload.cekPerSoal[k]))) cekBersih[k] = String(payload.cekPerSoal[k]);
    });
    if (sJwb.getRange(1, 17).getValue() !== 'cek_per_soal') sJwb.getRange(1, 17).setValue('cek_per_soal');
    sJwb.getRange(barisJwb, 17).setValue(JSON.stringify(cekBersih));
  }
  if (apakahRemedial_(asal[15], asal[6])) {
    bersihkanCacheServer_();
    return { status: 'success', overrideApplied: ovVal > aiVal, nilaiFinal: nilaiFinal, message: 'Nilai remedial ' + nilaiFinal + ' (' + String(asal[5] || '-') + ' - ' + namaTarget + ') tersimpan. Buka menu Remedial untuk menimpakannya ke nilai di bawah KKTP.' };
  }
  if (namaTarget && nilaiFinal > 0) {
    var sRapor = getSheetToleran('leger_rapor_jadi');
    if (sRapor.getLastRow() === 0) sRapor.appendRow(['id_rapor', 'id_sekolah', 'nama_siswa', 'kelas', 'mapel', 'nilai_rapor', 'deskripsi_capaian', 'kategori_penilaian', 'materi_ajar', 'tahun_ajaran']);
    sRapor.appendRow(['RPR-REV-' + new Date().getTime(), tenant, namaTarget,
      String(asal[4] || payload.kelas || '').trim(), String(asal[5] || payload.mapel || '').trim(),
      nilaiFinal, 'Hasil Review & Penilaian AI/Guru (' + (payload.nomorSoal || 'Essay/Smart Essay') + ')',
      String(asal[6] || payload.kategori || 'PH').trim(), 'Review Jawaban Essay/Smart Essay & Foto',
      TAHUN_AJARAN_DEFAULT, petaSemesterUjian_()[String(asal[15] || '')] || '']);
  }
  bersihkanCacheServer_();
  return { status: 'success', overrideApplied: ovVal > aiVal, nilaiFinal: nilaiFinal,
    message: 'Nilai ' + nilaiFinal + ' (' + String(asal[5] || '-') + ' - ' + namaTarget + ') disimpan dan dikirim ke Rapor.' };
}

/**
 * Refuses the legacy hard-coded BK PIN fallback. The existing verifier remains
 * responsible for comparison and throttling only when a Script Property exists.
 */
function elrSecCheckBkPinConfigured_(pin) {
  var configured = PropertiesService.getScriptProperties().getProperty('PIN_BRANKAS_BK');
  if (!configured || !String(configured).trim()) {
    return 'PIN Brankas BK belum dikonfigurasi oleh administrator. Akses privat ditutup sementara.';
  }
  return periksaPinBrankasBk_(pin);
}

/** Replacement for elrSecOverrideBkGetDaftarBerkasPrivat_. */
function elrSecOverrideBkGetDaftarBerkasPrivat_(idSekolah, pin) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  var tolak = elrSecCheckBkPinConfigured_(pin);
  if (tolak) return { status: 'error', message: tolak };
  var s = getSheetToleran('berkas_konseling_bk'), d = s.getDataRange().getValues(), list = [];
  for (var i = 1; i < d.length; i++) if (d[i][0] && elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) {
    list.unshift({ hariTanggal: String(d[i][2]), namaSiswa: String(d[i][3]), kelas: String(d[i][4]), jenisKonsultasi: String(d[i][5]), laporanTertulis: String(d[i][6]), tindakLanjut: String(d[i][7]) });
  }
  return { status: 'success', list: list };
}

/** Replacement for elrSecOverrideGetLaporanKonselingLintasRole_. */
function elrSecOverrideGetLaporanKonselingLintasRole_(idSekolah) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  var s = getSheetToleran('laporan_konseling_lintas_role'), d = s.getDataRange().getValues(), list = [];
  for (var i = 1; i < d.length; i++) if (d[i][0] && elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) {
    list.unshift({ hariTanggal: String(d[i][2]), namaSiswa: String(d[i][3]), kelas: String(d[i][4]), jenisKonsultasi: String(d[i][5]), tindakLanjut: String(d[i][6]), kalimatLaporan: String(d[i][7]) });
  }
  return list;
}

/** Replacement for elrSecOverridePiketGetDaftarKeterlambatan_. */
function elrSecOverridePiketGetDaftarKeterlambatan_(idSekolah) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  var sTelat = getSheetToleran('catatan_keterlambatan_piket'), d = sTelat.getDataRange().getValues(), list = [];
  for (var i = 1; i < d.length; i++) if (d[i][0] && elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) {
    list.unshift({ idTelat: String(d[i][0]), namaSiswa: String(d[i][2] || '-'), kelas: String(d[i][3] || '-'),
      tanggal: String(d[i][4] || '-'), menit: Number(d[i][5] || 0), alasan: String(d[i][6] || '-') });
  }
  return list;
}

/** Replacement for elrSecOverridePiketSetujuiDispensasiSiswa_. */
function elrSecOverridePiketSetujuiDispensasiSiswa_(idSekolah, idDisp, namaSiswa, kelas, kegiatan) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  var sDisp = getSheetToleran('surat_dispensasi_kegiatan'), d = sDisp.getDataRange().getValues();
  var wanted = String(idDisp || '').trim(), foundRow = 0;
  if (!wanted) return { status: 'error', message: 'ID dispensasi tidak valid.' };
  for (var i = 1; i < d.length; i++) {
    if (String(d[i][0] || '').trim() !== wanted || !elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) continue;
    if (foundRow) return { status: 'error', message: 'ID dispensasi ganda pada sekolah ini. Perlu verifikasi administrator.' };
    foundRow = i + 1;
  }
  if (!foundRow) return { status: 'error', message: 'Dispensasi tidak ditemukan pada sekolah aktif.' };
  var sPiket = getSheetToleran('absensi_guru_piket');
  if (sPiket.getLastRow() === 0) sPiket.appendRow(['id_absen', 'id_sekolah', 'nama_siswa', 'kelas', 'tanggal', 'status', 'keterangan']);
  var tgl = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy');
  sDisp.getRange(foundRow, 8).setValue('DISETUJUI_PIKET');
  sPiket.appendRow(['DSP-ABG-' + new Date().getTime(), tenant, namaSiswa, kelas, tgl, 'I', 'Dispensasi: ' + kegiatan]);
  bersihkanCacheServer_();
  return { status: 'success', message: 'Dispensasi disetujui! Status [I] + keterangan otomatis tercentang di seluruh Guru Mapel hari ini.' };
}

/** Replacement for elrSecOverrideUniversalSimpanDokumenPeran_. */
function elrSecOverrideUniversalSimpanDokumenPeran_(idSekolah, payload) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  payload = payload && typeof payload === 'object' ? payload : {};
  elrSecAssertPayloadTenant_(payload, tenant);
  var sDoc = getSheetToleran('ARSIP_DOKUMEN_LINTAS_PERAN');
  if (sDoc.getLastRow() === 0) sDoc.appendRow(['id_doc', 'id_sekolah', 'waktu', 'peran', 'modul', 'judul', 'sumber', 'url_lampiran', 'isi_teks']);
  if (payload.gdriveUrl) periksaTautanDrive_(payload.gdriveUrl);
  var lines = ekstrakBarisDariPayloadImpor_(payload), isiGabung = lines.join('\n').trim();
  var urlLamp = String(payload.gdriveUrl || '').trim();
  if (payload.b64File && payload.fileName) {
    var up = simpanKeDrive_(payload.fileName, payload.b64File, payload.mimeType || 'application/octet-stream', 'Dokumen_' + String(payload.peran || 'Peran').replace(/\s+/g, '_'));
    if (up) urlLamp = up;
  }
  var sumber = payload.gdriveUrl ? 'Link Google Drive' : (payload.fileName ? ('File: ' + payload.fileName) : 'Input Manual');
  var wkt = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm');
  sDoc.appendRow(['DOC-' + new Date().getTime(), tenant, wkt, payload.peran || 'Umum', payload.modul || 'Dokumen Umum',
    payload.judul || payload.fileName || 'Dokumen Tanpa Judul', sumber, urlLamp || '-', isiGabung || '-',
    (ELR_SESI_AKTIF_ && ELR_SESI_AKTIF_.username) || '']);
  catatAuditLog_(tenant, payload.peran || 'Pengguna', 'Input Dokumen (' + (payload.modul || 'Umum') + ')', '-', sumber);
  bersihkanCacheServer_();
  return { status: 'success', barisTerbaca: lines.length, isiTeks: isiGabung, urlLampiran: urlLamp,
    message: 'Dokumen berhasil diimpor & disimpan (' + lines.length + ' baris terbaca)!' };
}

/** Replacement for elrSecOverrideUniversalBacaDokumenPeran_. */
function elrSecOverrideUniversalBacaDokumenPeran_(idSekolah, peran) {
  wajibIzin_();
  var tenant = elrSecRequireActiveTenantForPatchB_(idSekolah);
  var sDoc = getSheetToleran('ARSIP_DOKUMEN_LINTAS_PERAN');
  if (sDoc.getLastRow() <= 1) return [];
  var d = sDoc.getDataRange().getValues(), pLow = String(peran || '').trim().toLowerCase(), out = [];
  for (var i = d.length - 1; i >= 1; i--) {
    if (!d[i][0] || !elrSecRowMatchesTenantPatchB_(d[i], tenant, 1)) continue;
    if (!pLow || pLow === 'semua' || String(d[i][3] || '').trim().toLowerCase() === pLow) {
      out.push({ idDoc: String(d[i][0]), waktu: String(d[i][2]), peran: String(d[i][3]), modul: String(d[i][4]),
        judul: String(d[i][5]), sumber: String(d[i][6]), urlLampiran: String(d[i][7]), isiTeks: String(d[i][8]), pengunggah: String(d[i][9] || '') });
    }
  }
  return out;
}

/** Map only the eight reviewed overrides; all other methods keep original behavior. */
function elrSecGetMethodOverrides_() {
  return {
    mapelGetJawabanEsaiUntukReview: elrSecOverrideMapelGetJawabanEsaiUntukReview_,
    mapelSimpanReviewNilaiEsai: elrSecOverrideMapelSimpanReviewNilaiEsai_,
    bkGetDaftarBerkasPrivat: elrSecOverrideBkGetDaftarBerkasPrivat_,
    getLaporanKonselingLintasRole: elrSecOverrideGetLaporanKonselingLintasRole_,
    piketGetDaftarKeterlambatan: elrSecOverridePiketGetDaftarKeterlambatan_,
    piketSetujuiDispensasiSiswa: elrSecOverridePiketSetujuiDispensasiSiswa_,
    universalSimpanDokumenPeran: elrSecOverrideUniversalSimpanDokumenPeran_,
    universalBacaDokumenPeran: elrSecOverrideUniversalBacaDokumenPeran_
  };
}
