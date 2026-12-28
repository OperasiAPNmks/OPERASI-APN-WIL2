/**
 * DATABASE PRODUKSI BARU
 * PT. Agrinas Pangan Nusantara (Persero) - Wilayah II Makassar
 * Backend Google Apps Script
 *
 * Instalasi:
 * 1. Buat Google Spreadsheet baru.
 * 2. Extensions > Apps Script.
 * 3. Ganti isi Code.gs dan index.html dengan file dalam paket ini.
 * 4. Jalankan setupDatabase() satu kali dan berikan izin.
 * 5. Deploy > New deployment > Web app.
 */

const APP_CONFIG = {
  title: 'Dashboard Data Proyek',
  company: 'PT. Agrinas Pangan Nusantara (Persero)',
  region: 'Wilayah II Makassar',
  timezone: 'Asia/Makassar',
  sheets: {
    projects: 'DATA_PAKET',
    contracts: 'DATA_KONTRAK',
    rbp: 'DATA_RBP',
    rbpHistory: 'RIWAYAT_RBP',
    realization: 'DATA_REALISASI_BIAYA',
    paymentRequests: 'DATA_PENGAJUAN_DANA',
    personnel: 'DATA_PERSONEL',
    assignments: 'PENUGASAN_PERSONEL',
    finance: 'DATA_KEUANGAN',
    monitoringTermin: 'MONITORING_TERMIN',
    alokasiTermin: 'ALOKASI_TERMIN',
    documents: 'DATA_DOKUMEN',
    logs: 'LOG_AKTIVITAS'
  }
};

// Header DATA_PAKET dipertahankan agar kompatibel dengan form/dashboard awal.
const PROJECT_HEADERS = [
  'ID_PAKET','KODE_PAKET','NAMA_PAKET','PROGRAM','PROVINSI',
  'SUMBER_DANA','TAHUN_ANGGARAN','STATUS_PROYEK','PERUSAHAAN_LEADFIRM',
  'PERUSAHAAN_MEMBER','JENIS_PENYEDIA','NILAI_KONTRAK','NILAI_PRODUKSI','NILAI_NET','NOMOR_KONTRAK',
  'TANGGAL_KONTRAK','NOMOR_SPMK','TANGGAL_SPMK','TANGGAL_MULAI',
  'TANGGAL_SELESAI','PROGRES_KEUANGAN','KETERANGAN','DIBUAT_PADA','DIUBAH_PADA','JENIS_KONTRAK','PORSI_LEADFIRM','PORSI_MEMBER'
];

const PPD_HEADERS_=['ID_PENGAJUAN','NOMOR_PENGAJUAN','ID_PAKET','KODE_PAKET','NAMA_PAKET','TANGGAL_PENGAJUAN','JENIS_BIAYA','PERUSAHAAN','KATEGORI','URAIAN','PENERIMA','NILAI_PENGAJUAN','URL_DOKUMEN','CATATAN','STATUS_APPROVAL','VERSI','RIWAYAT_JSON','DIBUAT_PADA','DIUBAH_PADA','PENGGUNA'];

const DATABASE_SCHEMAS = [
  { key: 'paymentRequests', headers: PPD_HEADERS_ },
  { key: 'projects', headers: PROJECT_HEADERS },
  { key: 'contracts', headers: [
    'ID_KONTRAK','ID_PAKET','KODE_PAKET','JENIS_DOKUMEN','NOMOR_KONTRAK',
    'TANGGAL_KONTRAK','NILAI_KONTRAK','NOMOR_SPMK','TANGGAL_SPMK',
    'TANGGAL_MULAI','TANGGAL_SELESAI','PENYEDIA_KSO','KETERANGAN',
    'DIBUAT_PADA','DIUBAH_PADA'
  ]},
  { key: 'rbp', headers: [
    'ID_RBP','ID_PAKET','KODE_PAKET','JENIS_RBP','REVISI','TANGGAL_RBP',
    'NILAI_RBP','STATUS_RBP','CATATAN','DIBUAT_PADA','DIUBAH_PADA'
  ]},
  { key: 'rbpHistory', headers: [
    'ID_RIWAYAT','ID_RBP','ID_PAKET','KODE_PAKET','JENIS_RBP',
    'REVISI_SEBELUMNYA','REVISI_BARU','NILAI_SEBELUMNYA','NILAI_BARU',
    'TANGGAL_PERUBAHAN','ALASAN_PERUBAHAN','PENGGUNA'
  ]},
  { key: 'realization', headers: [
    'ID_REALISASI','ID_PAKET','KODE_PAKET','NAMA_PAKET','TANGGAL_TRANSAKSI',
    'KATEGORI','URAIAN','PENERIMA','NILAI_PENGELUARAN','URL_BUKTI','CATATAN',
    'DIBUAT_PADA','DIUBAH_PADA','PENGGUNA','JENIS_BIAYA','PERUSAHAAN'
  ]},
  { key: 'personnel', headers: [
    'ID_PERSONEL','NIK','NAMA_PERSONEL','JENIS_KELAMIN','TEMPAT_LAHIR',
    'TANGGAL_LAHIR','PENDIDIKAN','JABATAN','KEAHLIAN','NO_HP','EMAIL',
    'ALAMAT','FOTO_URL','STATUS_PERSONEL','DIBUAT_PADA','DIUBAH_PADA'
  ]},
  { key: 'assignments', headers: [
    'ID_PENUGASAN','ID_PAKET','KODE_PAKET','ID_PERSONEL','NIK',
    'NAMA_PERSONEL','JABATAN_PENUGASAN','TANGGAL_MOBILISASI',
    'TANGGAL_DEMOBILISASI','STATUS_PENUGASAN','KETERANGAN',
    'DIBUAT_PADA','DIUBAH_PADA'
  ]},
  { key: 'finance', headers: [
    'ID_KEUANGAN','ID_PAKET','KODE_PAKET','TANGGAL_TRANSAKSI',
    'JENIS_TRANSAKSI','URAIAN','NOMOR_BUKTI','NILAI_RUPIAH',
    'SUMBER_DANA','PENERIMA_PEMBAYARAN','STATUS_PEMBAYARAN',
    'KETERANGAN','DIBUAT_PADA','DIUBAH_PADA'
  ]},
  // Monitoring termin: satu baris untuk setiap transaksi pencairan paket.
  // Relasi menggunakan KODE_PAKET; tidak memakai ID_PAKET atau NO_TERMIN.
  { key: 'monitoringTermin', headers: [
    'ID_TERMIN','KODE_PAKET','NAMA_PAKET','TANGGAL_PENCAIRAN',
    'NILAI_PENCAIRAN','KETERANGAN','DIBUAT_PADA','DIUBAH_PADA'
  ]},
  // Alokasi otomatis dari transaksi termin ke perusahaan sesuai porsi KSO.
  { key: 'alokasiTermin', headers: [
    'ID_ALOKASI','ID_TERMIN','KODE_PAKET','NAMA_PAKET',
    'NAMA_PERUSAHAAN','JENIS_KSO','PORSI_PERUSAHAAN',
    'NILAI_PENCAIRAN','TANGGAL_PENCAIRAN'
  ]},
  { key: 'documents', headers: [
    'ID_DOKUMEN','ID_PAKET','KODE_PAKET','JENIS_DOKUMEN',
    'NAMA_DOKUMEN','NOMOR_DOKUMEN','TANGGAL_DOKUMEN','URL_FILE',
    'STATUS_DOKUMEN','KETERANGAN','DIUNGGAH_PADA','PENGGUNA'
  ]},
  { key: 'logs', headers: ['WAKTU','AKSI','ID_PAKET','KETERANGAN','PENGGUNA'] }
];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle(APP_CONFIG.title + ' | ' + APP_CONFIG.region)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}


/* ==================== AKSES ADMIN / VIEWER ==================== */
const ACCESS_CONFIG = {
  admins: [
    'mawanhermawan89@gmail.com',
    'operasiapnmakassar@gmail.com'
  ]
};

/**
 * Identitas diambil dari sesi Google yang diverifikasi server.
 * Jika email tidak tersedia, akses ditolak (fail-closed).
 * Deploy web app: Execute as "User accessing the web app".
 */
function getAccessInfo() {
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) {
    return {
      authenticated: false,
      isAdmin: false,
      role: 'TIDAK TERVERIFIKASI',
      email: '',
      message: 'Email Google tidak dapat diverifikasi. Pastikan deployment menggunakan Execute as: User accessing the web app dan pengguna sudah login.'
    };
  }
  const isAdmin = ACCESS_CONFIG.admins.indexOf(email) !== -1;
  return {
    authenticated: true,
    isAdmin: isAdmin,
    role: isAdmin ? 'ADMIN' : 'VIEWER',
    email: email
  };
}

function requireAuthenticated_() {
  const info=getAccessInfo();
  if(!info.authenticated) throw new Error('Akses ditolak: email Google tidak dapat diverifikasi.');
  return info;
}
function requireReadSheets_(keys) {
  requireAuthenticated_();
  const ss=databaseSpreadsheet_();
  if(!ss) throw new Error('Spreadsheet database tidak tersedia. Pastikan Web App terikat ke spreadsheet yang benar.');
  keys.forEach(key=>{
    const name=APP_CONFIG.sheets[key], sh=ss.getSheetByName(name);
    if(!sh||sh.getLastRow()<1) throw new Error('Sheet '+name+' belum siap. Admin perlu menjalankan setupDatabase() satu kali.');
  });
  return ss;
}
function requireAdmin_() {
  const info = getAccessInfo();
  if (!info.authenticated) {
    throw new Error('Akses ditolak: identitas Google tidak dapat diverifikasi. Silakan login dan periksa konfigurasi deployment.');
  }
  if (!info.isAdmin) {
    throw new Error('Akses ditolak. Akun ' + info.email + ' hanya memiliki hak VIEWER.');
  }
  return info;
}

/** Membuat seluruh sheet database tanpa mengubah header/data yang sudah ada. */
function setupDatabase() {
  requireAdmin_();
  // Dashboard menjalankan beberapa permintaan baca secara paralel saat dibuka.
  // Kunci ini mencegah beberapa permintaan membuat/migrasi sheet bersamaan.
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = databaseSpreadsheet_();
    PropertiesService.getScriptProperties().setProperty("DATABASE_SPREADSHEET_ID", ss.getId());
    if (!ss) throw new Error('Spreadsheet aktif tidak ditemukan. Pastikan Code.gs terikat pada Google Spreadsheet database yang benar.');

    const created = [];
    DATABASE_SCHEMAS.forEach(schema => {
      const result = schema.key === 'projects'
        ? ensureProjectSheetSafe_(ss, APP_CONFIG.sheets[schema.key], schema.headers)
        : ensureSheetSafe_(ss, APP_CONFIG.sheets[schema.key], schema.headers);
      if (result.created) created.push(result.name);
    });

    SpreadsheetApp.flush();
    return {
      ok: true,
      message: 'Database siap. ' + DATABASE_SCHEMAS.length + ' sheet telah diperiksa.',
      sheets: DATABASE_SCHEMAS.map(s => APP_CONFIG.sheets[s.key]),
      created: created
    };
  } finally {
    lock.releaseLock();
  }
}

/** Migrasi aman DATA_PAKET versi awal: kolom lama dipertahankan, kolom baru ditambahkan di kanan. */
function ensureProjectSheetSafe_(ss, name, headers) {
  let sh = ss.getSheetByName(name), created = false;
  if (!sh) { sh = ss.insertSheet(name); created = true; }
  if (sh.getLastRow() === 0) {
    ensureHeaderCapacity_(sh,headers.length);sh.getRange(1,1,1,headers.length).setValues([headers]);
  } else {
    const lastCol = sh.getLastColumn();
    const current = sh.getRange(1,1,1,lastCol).getDisplayValues()[0].map(v=>String(v||'').trim());
    const oldPrefix = ['ID_PAKET','KODE_PAKET','NAMA_PAKET','PROGRAM','PROVINSI','KABUPATEN_KOTA','KECAMATAN','DESA_KELURAHAN','SUMBER_DANA','TAHUN_ANGGARAN','PENYEDIA_KSO','NILAI_KONTRAK','NOMOR_KONTRAK','TANGGAL_KONTRAK','NOMOR_SPMK','TANGGAL_SPMK','TANGGAL_MULAI','TANGGAL_SELESAI','PROGRES_FISIK','PROGRES_KEUANGAN','STATUS_PAKET','KETERANGAN','DIBUAT_PADA','DIUBAH_PADA'];
    const isLegacy = oldPrefix.every((h,i)=>current[i]===h);
    const knownHeaders = new Set([...headers, ...oldPrefix]);
    const hasRecognizedStructure = current[0]===headers[0] && current.every(Boolean) && new Set(current).size===current.length && current.includes("KODE_PAKET") && current.includes("NAMA_PAKET");
    if (!isLegacy && !hasRecognizedStructure) {
      const missing = headers.filter(h=>!current.includes(h));
      throw new Error('Struktur sheet "'+name+'" tidak dikenali. Header dan data tidak diubah. Kolom yang belum ditemukan: '+missing.join(', '));
    }
    const missing = headers.filter(h=>!current.includes(h));
    if (missing.length) {ensureHeaderCapacity_(sh,lastCol+missing.length);sh.getRange(1,lastCol+1,1,missing.length).setValues([missing]);}
  }
  sh.setFrozenRows(1);
  sh.getRange(1,1,1,sh.getLastColumn()).setFontWeight('bold').setBackground('#123B32').setFontColor('#FFFFFF');
  return {name:name,created:created};
}

/**
 * Sheet kosong: buat header.
 * Sheet berisi data: cocokkan header; jika berbeda, hentikan tanpa menimpa.
 */
function ensureSheetSafe_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  let created = false;
  if (!sh) {
    sh = ss.insertSheet(name);
    created = true;
  }

  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastRow === 0 || (lastRow === 1 && lastCol === 0)) {
    ensureHeaderCapacity_(sh,headers.length);sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const current = lastCol ? sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(v=>String(v||'').trim()) : [];
    if(current[0]!==headers[0] || current.some(x=>!x) || new Set(current).size!==current.length)throw new Error('Header '+name+' tidak aman untuk migrasi. Periksa kolom ID, header kosong atau duplikat.');
    const missing=headers.filter(x=>!current.includes(x));
    if(missing.length){ensureHeaderCapacity_(sh,lastCol+missing.length);sh.getRange(1,lastCol+1,1,missing.length).setValues([missing]);}

  }

  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold').setBackground('#123B32').setFontColor('#FFFFFF');
  return { name: name, created: created };
}

function getDashboardData(filters) {
  requireReadSheets_(['projects']);
  filters = filters || {};
  const all = readProjects_();
  const q = String(filters.q || '').toLowerCase().trim();
  const rows = all.filter(p => {
    const matchQ = !q || [p.kode,p.nama,p.program,p.kabupaten,p.provinsi,p.penyedia]
      .join(' ').toLowerCase().includes(q);
    const matchStatus = !filters.status || filters.status === 'Semua Status' || p.status === filters.status;
    const matchProv = !filters.provinsi || filters.provinsi === 'Semua Provinsi' || p.provinsi === filters.provinsi;
    const matchYear = !filters.tahun || filters.tahun === 'Semua Tahun' || (p.tahunAnggaran||[p.tahun]).map(String).includes(String(filters.tahun));
    return matchQ && matchStatus && matchProv && matchYear;
  });

  const sum = key => all.reduce((a,p)=>a+(Number(p[key])||0),0);
  const countStatus = status => all.filter(p=>p.status===status).length;
  const active = all.filter(p=>['Berjalan','Persiapan','Belum Mobilisasi'].includes(p.status));
  const avgProgress = active.length ? active.reduce((a,p)=>a+(Number(p.progresFisik)||0),0)/active.length : 0;
  const provinces = [...new Set(all.map(p=>p.provinsi).filter(Boolean))].sort();
  const years = [...new Set(all.flatMap(p=>(p.tahunAnggaran||[p.tahun]).map(String)).filter(Boolean))].sort().reverse();

  return {
    config: APP_CONFIG,
    stats: {
      total: all.length,
      berjalan: countStatus('Berjalan'),
      selesai: countStatus('Selesai'),
      persiapan: countStatus('Persiapan') + countStatus('Belum Mobilisasi'),
      nilaiKontrak: sum('nilaiKontrak'),
      rataProgres: Math.round(avgProgress*10)/10
    },
    charts: {
      status: ['Persiapan','Belum Mobilisasi','Berjalan','Selesai','Dihentikan'].map(s=>({label:s,value:countStatus(s)})),
      progress: [
        {label:'0–25%',value:all.filter(p=>p.progresFisik>=0 && p.progresFisik<=25).length},
        {label:'26–50%',value:all.filter(p=>p.progresFisik>25 && p.progresFisik<=50).length},
        {label:'51–75%',value:all.filter(p=>p.progresFisik>50 && p.progresFisik<=75).length},
        {label:'76–99%',value:all.filter(p=>p.progresFisik>75 && p.progresFisik<100).length},
        {label:'100%',value:all.filter(p=>p.progresFisik>=100).length}
      ]
    },
    filters: {provinces,years},
    projects: rows.sort((a,b)=>String(b.diubahPada).localeCompare(String(a.diubahPada)))
  };
}

function saveProject(data) {
  requireAdmin_();
  validateProject_(data);
  setupDatabase();
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try {
  const sh = databaseSpreadsheet_().getSheetByName(APP_CONFIG.sheets.projects);
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const id = String(data.id || '').trim() || Utilities.getUuid();
  const now = new Date();
  const idCol=headers.indexOf('ID_PAKET');if(idCol<0)throw new Error('Header ID_PAKET tidak tersedia.');
  const existingindex = values.findindex((r,i)=>i>0 && String(r[idCol])===id);
  if(data.id&&existingindex<1)throw new Error('Paket yang akan diubah tidak ditemukan. Sinkronkan data terlebih dahulu.');
  const createdCol = headers.indexOf('DIBUAT_PADA');
  const created = existingindex > 0 && createdCol >= 0 ? values[existingindex][createdCol] : now;
  const rowObj = {
    ID_PAKET:id, KODE_PAKET:String(data.kode||'').trim(), NAMA_PAKET:String(data.nama||'').trim(),
    PROGRAM:data.program||'', PROVINSI:data.provinsi||'', SUMBER_DANA:data.sumberDana||'',
    TAHUN_ANGGARAN:JSON.stringify(normalizeYears_(data.tahunAnggaran, data.tahun)), STATUS_PROYEK:data.statusProyek||'Tunggal',
    PERUSAHAAN_LEADFIRM:data.statusProyek==='KSO'?(data.leadfirm||''):'',
    PERUSAHAAN_MEMBER:data.statusProyek==='KSO'?JSON.stringify(Array.isArray(data.members)?data.members.map(m=>String(typeof m==='string'?m:(m.nama||''))).filter(Boolean):[]):'',
    PORSI_LEADFIRM:data.statusProyek==='KSO'?(Number(data.porsiLeadfirm)||0):'',
    PORSI_MEMBER:data.statusProyek==='KSO'?JSON.stringify(Array.isArray(data.members)?data.members.map(m=>{const pct=Number(m.porsi)||0,share=pct/100,kontrak=Number(data.nilaiKontrak)||0;return {nama:String(typeof m==='string'?m:(m.nama||'')),porsi:pct,nilaiKontrak:kontrak*share,nilaiProduksi:kontrak*100/111*share,nilaiNet:kontrak*96.5/111*share};}).filter(m=>m.nama):[]):'',
    JENIS_PENYEDIA:data.statusProyek==='KSO'?(data.jenisPenyedia||'Leadfirm'):'',
    NILAI_KONTRAK:Number(data.nilaiKontrak)||0,
    NILAI_PRODUKSI:(Number(data.nilaiKontrak)||0)*100/111,
    NILAI_NET:(Number(data.nilaiKontrak)||0)*96.5/111, NOMOR_KONTRAK:data.nomorKontrak||'',
    TANGGAL_KONTRAK:parseDate_(data.tanggalKontrak), NOMOR_SPMK:data.nomorSpmk||'',
    TANGGAL_SPMK:parseDate_(data.tanggalSpmk), TANGGAL_MULAI:parseDate_(data.tanggalMulai),
    TANGGAL_SELESAI:parseDate_(data.tanggalSelesai), PROGRES_KEUANGAN:Number(data.progresKeuangan)||0,
    KETERANGAN:data.keterangan||'', DIBUAT_PADA:created, DIUBAH_PADA:now, JENIS_KONTRAK:data.jenisKontrak||'Single Year Contract'
  };
  if(existingindex>0){
    // Form tidak mengubah progres keuangan maupun kolom tambahan yang dikelola modul lain.
    if(data.progresKeuangan===undefined||data.progresKeuangan===null||data.progresKeuangan==='')delete rowObj.PROGRES_KEUANGAN;
    // Tulis hanya rentang kolom milik formulir (rumus/kolom tambahan tidak ditimpa).
    let start=-1,block=[];
    const flush=()=>{if(start>=0){sh.getRange(existingindex+1,start+1,1,block.length).setValues([block]);start=-1;block=[];}};
    headers.forEach((h,i)=>{if(Object.prototype.hasOwnProperty.call(rowObj,h)&&rowObj[h]!==undefined){if(start<0)start=i;block.push(rowObj[h]);}else flush();});flush();
  }else sh.appendRow(headers.map(h=>rowObj[h]!==undefined?rowObj[h]:''));
  logActivity_(existingindex>0?'UBAH':'TAMBAH',id,data.nama||'');
  return {ok:true,message:existingindex>0?'Data paket diperbarui.':'Paket pekerjaan berhasil ditambahkan.'};
  } finally {lock.releaseLock();}
}

function deleteProject(id) {
  requireAdmin_();
  if (!id) throw new Error('ID paket tidak ditemukan.');
  setupDatabase();
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const ss=databaseSpreadsheet_(),req=ss.getSheetByName(APP_CONFIG.sheets.paymentRequests);
    if(req&&req.getLastRow()>1){const a=req.getDataRange().getValues(),i=a[0].indexOf('ID_PAKET');if(i>=0&&a.slice(1).some(r=>String(r[i])===String(id)))throw new Error('Paket memiliki riwayat pengajuan dana. Tidak dapat dihapus.');}
    const sh = ss.getSheetByName(APP_CONFIG.sheets.projects);
    const values = sh.getDataRange().getValues();
    const idx = values.findindex((r,i)=>i>0 && String(r[0])===String(id));
    if (idx < 1) throw new Error('Data paket tidak ditemukan.');
    const name = values[idx][2];
    sh.deleteRow(idx+1);
    logActivity_('HAPUS',id,name);
    return {ok:true,message:'Data paket berhasil dihapus.'};
  }finally{lock.releaseLock();}
}

function readProjects_() {
  const sh = databaseSpreadsheet_().getSheetByName(APP_CONFIG.sheets.projects);
  if (!sh || sh.getLastRow()<2) return [];
  const data = sh.getDataRange().getValues();
  const h = data[0].map(String);
  return data.slice(1).filter(r=>r[0]).map(r=>{
    const o={}; h.forEach((k,i)=>o[k]=r[i]);
    return {
      id:String(o.ID_PAKET||''), kode:String(o.KODE_PAKET||''), nama:String(o.NAMA_PAKET||''),
      program:String(o.PROGRAM||''), provinsi:String(o.PROVINSI||''), sumberDana:String(o.SUMBER_DANA||''),
      tahun:parseYears_(o.TAHUN_ANGGARAN)[0]||'', tahunAnggaran:parseYears_(o.TAHUN_ANGGARAN), jenisKontrak:String(o.JENIS_KONTRAK||'Single Year Contract'), statusProyek:String(o.STATUS_PROYEK||'Tunggal'),
      leadfirm:String(o.PERUSAHAAN_LEADFIRM||''), members:parseMemberDetails_(o.PORSI_MEMBER || o.PERUSAHAAN_MEMBER).map(m=>{const pct=Number(m.porsi)||0,share=pct/100,kontrak=Number(o.NILAI_KONTRAK)||0;return {...m,nilaiKontrak:kontrak*share,nilaiProduksi:kontrak*100/111*share,nilaiNet:kontrak*96.5/111*share};}),
      porsiLeadfirm:Number(o.PORSI_LEADFIRM)||0,
      nilaiLeadfirm:(Number(o.NILAI_KONTRAK)||0)*(Number(o.PORSI_LEADFIRM)||0)/100,
      nilaiProduksiLeadfirm:(Number(o.NILAI_KONTRAK)||0)*100/111*(Number(o.PORSI_LEADFIRM)||0)/100,
      nilaiNetLeadfirm:(Number(o.NILAI_KONTRAK)||0)*96.5/111*(Number(o.PORSI_LEADFIRM)||0)/100,
      jenisPenyedia:String(o.JENIS_PENYEDIA||''), penyedia:String(o.JENIS_PENYEDIA||''),
      nilaiKontrak:Number(o.NILAI_KONTRAK)||0,
      nilaiProduksi:Number(o.NILAI_PRODUKSI)||((Number(o.NILAI_KONTRAK)||0)*100/111),
      nilaiNet:Number(o.NILAI_NET)||((Number(o.NILAI_KONTRAK)||0)*96.5/111), nomorKontrak:String(o.NOMOR_KONTRAK||''),
      tanggalKontrak:formatDate_(o.TANGGAL_KONTRAK), nomorSpmk:String(o.NOMOR_SPMK||''),
      tanggalSpmk:formatDate_(o.TANGGAL_SPMK), tanggalMulai:formatDate_(o.TANGGAL_MULAI),
      tanggalSelesai:formatDate_(o.TANGGAL_SELESAI), progresFisik:0,
      progresKeuangan:Number(o.PROGRES_KEUANGAN)||0, status:String(o.STATUS_PROYEK||'Tunggal'),
      keterangan:String(o.KETERANGAN||''), dibuatPada:formatDateTime_(o.DIBUAT_PADA),
      diubahPada:formatDateTime_(o.DIUBAH_PADA)
    };
  });
}

function validateProject_(d) {
  if(!d || !String(d.nama||'').trim()) throw new Error('Nama paket pekerjaan wajib diisi.');
  if(!String(d.kode||'').trim()) throw new Error('Kode paket wajib diisi.');
  if(!['Tunggal','KSO'].includes(String(d.statusProyek||'Tunggal'))) throw new Error('Status proyek tidak valid.');
  if(!['Single Year Contract','Multi Year Contract'].includes(String(d.jenisKontrak||'Single Year Contract'))) throw new Error('Jenis kontrak tidak valid.');
  const kontrak=Number(d.nilaiKontrak||0);
  if(!isFinite(kontrak)||kontrak<0)throw new Error('Nilai kontrak harus berupa angka nol atau lebih.');
  const years=normalizeYears_(d.tahunAnggaran, d.tahun);
  if(!years.length) throw new Error('Tahun Anggaran wajib diisi.');
  if(d.jenisKontrak==='Single Year Contract' && years.length!==1) throw new Error('Single Year Contract hanya boleh memiliki satu Tahun Anggaran.');
  if(d.jenisKontrak==='Multi Year Contract' && years.length<2) throw new Error('Multi Year Contract wajib memiliki minimal dua Tahun Anggaran.');
  if(d.statusProyek==='KSO') {
    if(!String(d.leadfirm||'').trim()) throw new Error('Perusahaan Leadfirm wajib diisi untuk proyek KSO.');
    if(!Array.isArray(d.members) || !d.members.some(x=>String(typeof x==='string'?x:(x.nama||'')).trim())) throw new Error('Minimal satu perusahaan Member wajib diisi untuk proyek KSO.');
    if(d.members.some(m=>!m||typeof m!=='object'||!String(m.nama||'').trim()||m.porsi===undefined||m.porsi===null||m.porsi===''))throw new Error('Nama dan porsi setiap perusahaan Member wajib diisi.');
    if(d.porsiLeadfirm===undefined||d.porsiLeadfirm===null||d.porsiLeadfirm==='')throw new Error('Porsi Leadfirm wajib diisi.');
    const leadPct=Number(d.porsiLeadfirm);
    if(!isFinite(leadPct)||leadPct<0||leadPct>100) throw new Error('Porsi Leadfirm harus 0 sampai 100%.');
    const memberPct=d.members.reduce((a,m)=>a+(Number(typeof m==='string'?0:m.porsi)||0),0);
    if(d.members.some(m=>!isFinite(Number(m.porsi))||Number(m.porsi)<0||Number(m.porsi)>100)) throw new Error('Porsi setiap Member harus 0 sampai 100%.');
    if(Math.abs(leadPct+memberPct-100)>0.0001) throw new Error('Total Porsi Leadfirm dan seluruh Member harus tepat 100%.');
    if(!['Leadfirm','Member'].includes(String(d.jenisPenyedia||''))) throw new Error('Pilih jenis Penyedia/KSO: Leadfirm atau Member.');
  }
  const n=Number(d.progresKeuangan||0);
  if(!isFinite(n)||n<0||n>100) throw new Error('Progres keuangan harus berada pada rentang 0 sampai 100%.');
}
function normalizeYears_(years, fallback) {
  let list = Array.isArray(years) ? years : (years ? [years] : (fallback ? [fallback] : []));
  list = [...new Set(list.map(v=>String(v||'').trim()).filter(v=>/^\d{4}$/.test(v)))];
  return list;
}
function parseYears_(v) {
  if (v === null || v === undefined || v === '') return [];
  try { const a=JSON.parse(String(v)); if(Array.isArray(a)) return normalizeYears_(a); } catch(e) {}
  return normalizeYears_([String(v)]);
}
function parseMemberDetails_(v) {
  if (!v) return [];
  let a=[];
  if (Array.isArray(v)) a=v; else { try { a=JSON.parse(String(v)); } catch(e) { a=String(v).split(/[,;\n]/).map(x=>x.trim()).filter(Boolean); } }
  if (!Array.isArray(a)) return [];
  return a.map(m=>typeof m==='string'?{nama:m,porsi:0,nilai:0}:{nama:String(m.nama||''),porsi:Number(m.porsi)||0,nilai:Number(m.nilai)||0}).filter(m=>m.nama);
}
function parseMembers_(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  try { const a=JSON.parse(String(v)); return Array.isArray(a)?a:[]; } catch(e) { return String(v).split(/[,;\n]/).map(x=>x.trim()).filter(Boolean); }
}
function parseDate_(v){return v?new Date(v+'T00:00:00'):'';}
function formatDate_(v){return v instanceof Date&&!isNaN(v)?Utilities.formatDate(v,APP_CONFIG.timezone,'yyyy-MM-dd'):'';}
function formatDateTime_(v){return v instanceof Date&&!isNaN(v)?Utilities.formatDate(v,APP_CONFIG.timezone,'yyyy-MM-dd HH:mm'):'';}
function logActivity_(action,id,desc){
  const sh=databaseSpreadsheet_().getSheetByName(APP_CONFIG.sheets.logs);
  if(sh) sh.appendRow([new Date(),action,id,desc,Session.getActiveUser().getEmail()||'']);
}


/** Mengambil ringkasan RBP terbaru per paket dan jenis RBP. */
function getRbpData() {
  try {
    const ss = requireReadSheets_(['projects','rbp','rbpHistory']);
    const projects = readProjects_();
    if (!ss) throw new Error('Spreadsheet database tidak tersedia pada sesi Web App.');
    const sh = ss.getSheetByName(APP_CONFIG.sheets.rbp);
    if (!sh) throw new Error('Sheet DATA_RBP tidak ditemukan.');
    const vals = sh.getDataRange().getValues();
    if (!vals.length) throw new Error('Sheet DATA_RBP belum memiliki header.');
    const headers = vals[0].map(v => String(v || '').trim());
    const required = ['ID_RBP','ID_PAKET','KODE_PAKET','JENIS_RBP','REVISI','TANGGAL_RBP','NILAI_RBP','STATUS_RBP','CATATAN','DIUBAH_PADA'];
    const missing = required.filter(h => headers.indexOf(h) < 0);
    if (missing.length) throw new Error('Header DATA_RBP belum sesuai. Kolom yang belum ada: ' + missing.join(', '));
    const idx = Object.fromEntries(headers.map((h,i)=>[h,i]));
    const latest = {};
    vals.slice(1).forEach(r => {
      if (!r[idx.ID_RBP]) return;
      const key = String(r[idx.ID_PAKET]) + '|' + String(r[idx.JENIS_RBP]);
      const item = {
        id:String(r[idx.ID_RBP]), idPaket:String(r[idx.ID_PAKET]), kode:String(r[idx.KODE_PAKET]||''),
        jenis:String(r[idx.JENIS_RBP]||''), revisi:Number(r[idx.REVISI])||1,
        tanggal:formatDate_(r[idx.TANGGAL_RBP]), nilai:Number(r[idx.NILAI_RBP])||0,
        status:String(r[idx.STATUS_RBP]||'Draft'), catatan:String(r[idx.CATATAN]||''),
        diubahPada:r[idx.DIUBAH_PADA] instanceof Date ? r[idx.DIUBAH_PADA].getTime() : 0
      };
      if (!latest[key] || item.revisi > latest[key].revisi || (item.revisi === latest[key].revisi && item.diubahPada >= latest[key].diubahPada)) latest[key] = item;
    });
    const isApnCompany_ = name => String(name||'').toUpperCase().replace(/[^A-Z0-9]/g,'').includes('AGRINASPANGANNUSANTARA');
    const apnShare_ = p => {
      if ((p.statusProyek||'Tunggal') !== 'KSO') return 100;
      let share = 0;
      if (isApnCompany_(p.leadfirm)) share += Number(p.porsiLeadfirm)||0;
      (p.members||[]).forEach(m => { if (isApnCompany_(m.nama)) share += Number(m.porsi)||0; });
      return share;
    };
    const records = Object.values(latest).map(r => {
      const p = projects.find(x=>x.id===r.idPaket) || {};
      const isGlobal = r.jenis === 'RBP_GLOBAL';
      const porsiApn = p.id ? apnShare_(p) : 0;
      const baseProd = Number(p.nilaiProduksi)||0, baseNet = Number(p.nilaiNet)||0;
      const denomProd = isGlobal ? baseProd : baseProd*porsiApn/100;
      const denomNet = isGlobal ? baseNet : baseNet*porsiApn/100;
      return {...r, namaPaket:p.nama||'', statusProyek:p.statusProyek||'Tunggal', porsiApn,
        nilaiProduksi:denomProd, nilaiNet:denomNet,
        persenProduksi:denomProd > 0 ? r.nilai/denomProd*100 : null, persenNet:denomNet > 0 ? r.nilai/denomNet*100 : null};
    });
    const hist = ss.getSheetByName(APP_CONFIG.sheets.rbpHistory);
    const hv=hist.getDataRange().getValues(), hh=hv[0].map(v=>String(v||'').trim()), hi=Object.fromEntries(hh.map((h,i)=>[h,i]));
    const missingHistory=DATABASE_SCHEMAS.find(x=>x.key==='rbpHistory').headers.filter(h=>hi[h]===undefined);
    if(missingHistory.length) throw new Error('Header RIWAYAT_RBP belum sesuai: '+missingHistory.join(', '));
    const projectMap=new Map(projects.map(p=>[String(p.id),p]));
    const history=hv.slice(1).filter(r=>r[hi.ID_RIWAYAT]).map(r=>{
      const idPaket=String(r[hi.ID_PAKET]||''), p=projectMap.get(idPaket)||{}, date=r[hi.TANGGAL_PERUBAHAN];
      return {id:String(r[hi.ID_RIWAYAT]),idPaket,kode:String(r[hi.KODE_PAKET]||p.kode||''),namaPaket:p.nama||'',jenis:String(r[hi.JENIS_RBP]||''),
        revisiSebelum:Number(r[hi.REVISI_SEBELUMNYA])||0,revisiBaru:Number(r[hi.REVISI_BARU])||0,nilaiSebelum:Number(r[hi.NILAI_SEBELUMNYA])||0,
        nilaiBaru:r[hi.NILAI_BARU]===''?null:Number(r[hi.NILAI_BARU])||0,dihapus:r[hi.NILAI_BARU]==='',tanggal:formatDateTime_(date)||String(date||''),waktu:date instanceof Date?date.getTime():0,
        alasan:String(r[hi.ALASAN_PERUBAHAN]||''),pengguna:String(r[hi.PENGGUNA]||'')};
    }).reverse().sort((a,b)=>b.waktu-a.waktu);
    return {ok:true,projects:projects.map(p=>({id:p.id,kode:p.kode,nama:p.nama,statusProyek:p.statusProyek,nilaiProduksi:p.nilaiProduksi,nilaiNet:p.nilaiNet,leadfirm:p.leadfirm,members:p.members||[],porsiLeadfirm:p.porsiLeadfirm,porsiApn:apnShare_(p)})),records,history,historyCount:history.length};
  } catch (err) {
    console.error('getRbpData gagal: ' + (err && err.stack ? err.stack : err));
    throw new Error('Gagal memuat RBP: ' + (err && err.message ? err.message : String(err)));
  }
}

/** Setiap penyimpanan menjadi revisi baru; data revisi sebelumnya tetap tersimpan. */
function saveRbp(data) {
  requireAdmin_();
  setupDatabase();
  if (!data || !data.idPaket) throw new Error('Pilih paket pekerjaan.');
  const jenis = String(data.jenis||'');
  if (!['RBP_GLOBAL','RBP_APN'].includes(jenis)) throw new Error('Jenis RBP tidak valid.');
  const projects = readProjects_();
  const project = projects.find(p=>p.id===String(data.idPaket));
  if (!project) throw new Error('Paket pekerjaan tidak ditemukan.');
  if (project.statusProyek==='Tunggal' && jenis==='RBP_GLOBAL') throw new Error('Proyek Tunggal hanya dapat menginput Nilai RBP APN.');
  const nilai = Number(data.nilai);
  if (!isFinite(nilai) || nilai<0) throw new Error('Nilai RBP harus berupa angka nol atau lebih.');
  if (!data.tanggal) throw new Error('Tanggal RBP wajib diisi.');
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try {
  const ss=databaseSpreadsheet_(), sh=ss.getSheetByName(APP_CONFIG.sheets.rbp), hist=ss.getSheetByName(APP_CONFIG.sheets.rbpHistory);
  const all=sh.getDataRange().getValues(), h=all[0].map(String), ix=Object.fromEntries(h.map((x,i)=>[x,i]));
  const prior=all.slice(1).filter(r=>String(r[ix.ID_PAKET])===project.id && String(r[ix.JENIS_RBP])===jenis);
  const priorRow=prior.sort((a,b)=>(Number(b[ix.REVISI])||0)-(Number(a[ix.REVISI])||0))[0]||null;
  const hv=hist.getDataRange().getValues(), hi=Object.fromEntries(hv[0].map((h,i)=>[String(h),i]));
  const maxHistory=hv.slice(1).filter(r=>String(r[hi.ID_PAKET])===project.id&&String(r[hi.JENIS_RBP])===jenis).reduce((m,r)=>Math.max(m,Number(r[hi.REVISI_BARU])||0),0);
  const revision=Math.max(maxHistory,priorRow?(Number(priorRow[ix.REVISI])||1):0)+1;
  const oldValue=priorRow?Number(priorRow[ix.NILAI_RBP])||0:0;
  const id=Utilities.getUuid(), now=new Date();
  const obj={ID_RBP:id,ID_PAKET:project.id,KODE_PAKET:project.kode,JENIS_RBP:jenis,REVISI:revision,TANGGAL_RBP:parseDate_(data.tanggal),NILAI_RBP:nilai,STATUS_RBP:data.status||'Draft',CATATAN:data.catatan||'',DIBUAT_PADA:now,DIUBAH_PADA:now};
  sh.appendRow(h.map(k=>obj[k]!==undefined?obj[k]:''));
  const hh=hist.getDataRange().getValues()[0].map(String);
  const ho={ID_RIWAYAT:Utilities.getUuid(),ID_RBP:id,ID_PAKET:project.id,KODE_PAKET:project.kode,JENIS_RBP:jenis,REVISI_SEBELUMNYA:priorRow?(Number(priorRow[ix.REVISI])||1):0,REVISI_BARU:revision,NILAI_SEBELUMNYA:oldValue,NILAI_BARU:nilai,TANGGAL_PERUBAHAN:now,ALASAN_PERUBAHAN:data.catatan|| (revision===1?'Input awal RBP':'Pembaruan RBP'),PENGGUNA:Session.getActiveUser().getEmail()||''};
  hist.appendRow(hh.map(k=>ho[k]!==undefined?ho[k]:''));
  logActivity_('SIMPAN RBP',project.id,project.nama+' - '+jenis+' Rev. '+revision);
  return {ok:true,message:'RBP berhasil disimpan sebagai Revisi '+revision+'.'};
  } finally {lock.releaseLock();}
}

/**
 * Menghapus satu record RBP dari DATA_RBP.
 * Catatan RIWAYAT_RBP tetap dipertahankan sebagai jejak audit.
 * Jika yang dihapus adalah revisi terbaru, revisi sebelumnya akan kembali menjadi data aktif.
 */
function deleteRbp(id) {
  requireAdmin_();
  id = String(id || '').trim();
  if (!id) throw new Error('ID RBP tidak ditemukan.');
  setupDatabase();

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = databaseSpreadsheet_();
    const sh = ss.getSheetByName(APP_CONFIG.sheets.rbp);
    const hist = ss.getSheetByName(APP_CONFIG.sheets.rbpHistory);
    const values = sh.getDataRange().getValues();
    if (values.length < 2) throw new Error('Data RBP tidak ditemukan.');

    const headers = values[0].map(String);
    const ix = Object.fromEntries(headers.map((h, i) => [h, i]));
    const rowindex = values.findindex((row, i) => i > 0 && String(row[ix.ID_RBP]) === id);
    if (rowindex < 1) throw new Error('Data RBP tidak ditemukan atau sudah dihapus.');

    const row = values[rowindex];
    const idPaket = String(row[ix.ID_PAKET] || '');
    const kode = String(row[ix.KODE_PAKET] || '');
    const jenis = String(row[ix.JENIS_RBP] || '');
    const revisi = Number(row[ix.REVISI]) || 1;
    const nilai = Number(row[ix.NILAI_RBP]) || 0;

    // Catat tindakan penghapusan sebelum menghapus baris utama.
    if (hist) {
      const hh = hist.getDataRange().getValues()[0].map(String);
      const ho = {
        ID_RIWAYAT: Utilities.getUuid(),
        ID_RBP: id,
        ID_PAKET: idPaket,
        KODE_PAKET: kode,
        JENIS_RBP: jenis,
        REVISI_SEBELUMNYA: revisi,
        REVISI_BARU: revisi,
        NILAI_SEBELUMNYA: nilai,
        NILAI_BARU: '',
        TANGGAL_PERUBAHAN: new Date(),
        ALASAN_PERUBAHAN: 'Penghapusan record RBP dari tabel aktif',
        PENGGUNA: Session.getActiveUser().getEmail() || ''
      };
      hist.appendRow(hh.map(k => ho[k] !== undefined ? ho[k] : ''));
    }

    sh.deleteRow(rowindex + 1);
    logActivity_('HAPUS RBP', idPaket, kode + ' - ' + jenis + ' Rev. ' + revisi);
    return { ok: true, message: 'Data RBP berhasil dihapus. Riwayat audit tetap tersimpan.' };
  } finally {
    lock.releaseLock();
  }
}



/* ==================== MONITORING PENCAIRAN TERMIN ==================== */

/** Mengambil daftar paket dan transaksi termin beserta alokasi per perusahaan. */
function getMonitoringTerminData() {
  requireReadSheets_(['projects', 'monitoringTermin', 'alokasiTermin']);
  const ss = databaseSpreadsheet_();
  const sh = ss.getSheetByName(APP_CONFIG.sheets.monitoringTermin);
  const vals = sh.getDataRange().getValues();
  const h = vals[0].map(String), ix = Object.fromEntries(h.map((x,i)=>[x,i]));
  const projects = readProjects_();
  const records = vals.slice(1).filter(r=>r[ix.ID_TERMIN]).map(r=>({
    id:String(r[ix.ID_TERMIN]), kode:String(r[ix.KODE_PAKET]||''),
    nama:String(r[ix.NAMA_PAKET]||''), tanggal:formatDate_(r[ix.TANGGAL_PENCAIRAN]),
    nilai:Number(r[ix.NILAI_PENCAIRAN])||0, keterangan:String(r[ix.KETERANGAN]||''),
    dibuatPada:formatDateTime_(r[ix.DIBUAT_PADA]), diubahPada:formatDateTime_(r[ix.DIUBAH_PADA])
  }));
  const allocationSheet=ss.getSheetByName(APP_CONFIG.sheets.alokasiTermin);
  const av=allocationSheet.getDataRange().getValues(), ah=av[0].map(String), ai=Object.fromEntries(ah.map((x,i)=>[x,i]));
  const allocations=av.slice(1).filter(r=>r[ai.ID_ALOKASI]).map(r=>({
    id:String(r[ai.ID_ALOKASI]), idTermin:String(r[ai.ID_TERMIN]), kode:String(r[ai.KODE_PAKET]||''),
    nama:String(r[ai.NAMA_PAKET]||''), perusahaan:String(r[ai.NAMA_PERUSAHAAN]||''),
    jenis:String(r[ai.JENIS_KSO]||''), porsi:Number(r[ai.PORSI_PERUSAHAAN])||0,
    nilai:Number(r[ai.NILAI_PENCAIRAN])||0, tanggal:formatDate_(r[ai.TANGGAL_PENCAIRAN])
  }));
  return {projects, records, allocations};
}

/** Simpan transaksi termin. Relasi transaksi menggunakan KODE_PAKET. */
function saveMonitoringTermin(data) {
  requireAdmin_();
  setupDatabase();
  if (!data) throw new Error('Data pencairan tidak ditemukan.');
  const kode=String(data.kode||'').trim();
  const tanggal=String(data.tanggal||'').trim();
  const nilai=Number(data.nilai);
  if(!kode) throw new Error('Pilih paket pekerjaan.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw new Error('Tanggal pencairan wajib diisi.');
  if(!isFinite(nilai)||nilai<=0) throw new Error('Nilai pencairan harus lebih besar dari nol.');

  const lock=LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const ss=databaseSpreadsheet_();
    const project=readProjects_().find(p=>String(p.kode)===kode);
    if(!project) throw new Error('Paket pekerjaan tidak ditemukan.');
    const shares=terminCompanyShares_(project);
    if(!shares.length) throw new Error('Porsi perusahaan belum dapat dibaca dari data paket.');
    const totalShare=shares.reduce((s,x)=>s+x.porsi,0);
    if(Math.abs(totalShare-100)>0.0001) throw new Error('Total porsi perusahaan paket '+project.nama+' adalah '+totalShare+'%. Perbaiki hingga tepat 100% sebelum mencatat pencairan.');

    const sh=ss.getSheetByName(APP_CONFIG.sheets.monitoringTermin);
    const all=sh.getDataRange().getValues(), headers=all[0].map(String), ix=Object.fromEntries(headers.map((x,i)=>[x,i]));
    const id=String(data.id||'').trim()||Utilities.getUuid();
    const rowindex=all.findindex((r,i)=>i>0&&String(r[ix.ID_TERMIN])===id);
    const now=new Date();
    const created=rowindex>0?all[rowindex][ix.DIBUAT_PADA]:now;
    const obj={ID_TERMIN:id,KODE_PAKET:kode,NAMA_PAKET:project.nama,TANGGAL_PENCAIRAN:parseDate_(tanggal),NILAI_PENCAIRAN:nilai,KETERANGAN:String(data.keterangan||''),DIBUAT_PADA:created,DIUBAH_PADA:now};
    const row=headers.map(k=>obj[k]!==undefined?obj[k]:'');
    if(rowindex>0) sh.getRange(rowindex+1,1,1,headers.length).setValues([row]); else sh.appendRow(row);

    // Ganti hanya alokasi untuk transaksi ini; transaksi termin lain tetap utuh.
    const ash=ss.getSheetByName(APP_CONFIG.sheets.alokasiTermin);
    const av=ash.getDataRange().getValues(), ah=av[0].map(String), aix=Object.fromEntries(ah.map((x,i)=>[x,i]));
    for(let i=av.length-1;i>=1;i--) if(String(av[i][aix.ID_TERMIN])===id) ash.deleteRow(i+1);
    let allocated=0;
    shares.forEach((s,i)=>{
      // Rupiah dibulatkan; sisa pembulatan diberikan ke perusahaan terakhir agar total tetap sama.
      const amount=i===shares.length-1?nilai-allocated:Math.round(nilai*s.porsi/100);
      allocated+=amount;
      const a={ID_ALOKASI:Utilities.getUuid(),ID_TERMIN:id,KODE_PAKET:kode,NAMA_PAKET:project.nama,NAMA_PERUSAHAAN:s.nama,JENIS_KSO:s.jenis,PORSI_PERUSAHAAN:s.porsi,NILAI_PENCAIRAN:amount,TANGGAL_PENCAIRAN:parseDate_(tanggal)};
      ash.appendRow(ah.map(k=>a[k]!==undefined?a[k]:''));
    });
    logActivity_(rowindex>0?'UBAH TERMIN':'TAMBAH TERMIN',project.id,project.nama+' - '+nilai);
    return {ok:true,message:rowindex>0?'Data pencairan diperbarui dan alokasi dihitung ulang.':'Data pencairan berhasil disimpan dan dialokasikan.'};
  } finally { lock.releaseLock(); }
}

function deleteMonitoringTermin(id) {
  requireAdmin_();
  id=String(id||'').trim(); if(!id) throw new Error('ID transaksi termin tidak ditemukan.');
  setupDatabase();
  const lock=LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const ss=databaseSpreadsheet_();
    const sh=ss.getSheetByName(APP_CONFIG.sheets.monitoringTermin);
    const vals=sh.getDataRange().getValues(), h=vals[0].map(String), ix=Object.fromEntries(h.map((x,i)=>[x,i]));
    const ri=vals.findindex((r,i)=>i>0&&String(r[ix.ID_TERMIN])===id);
    if(ri<1) throw new Error('Transaksi termin tidak ditemukan.');
    const kode=String(vals[ri][ix.KODE_PAKET]||'');
    sh.deleteRow(ri+1);
    const ash=ss.getSheetByName(APP_CONFIG.sheets.alokasiTermin);
    const av=ash.getDataRange().getValues(), ah=av[0].map(String), ai=Object.fromEntries(ah.map((x,i)=>[x,i]));
    for(let i=av.length-1;i>=1;i--) if(String(av[i][ai.ID_TERMIN])===id) ash.deleteRow(i+1);
    logActivity_('HAPUS TERMIN',kode,'Transaksi '+id);
    return {ok:true,message:'Transaksi pencairan dan alokasinya berhasil dihapus.'};
  } finally { lock.releaseLock(); }
}

/** Daftar perusahaan dan porsi paket. Tunggal selalu dianggap APN 100%. */
function terminCompanyShares_(p) {
  const apn='PT Agrinas Pangan Nusantara (Persero)';
  if(String(p.statusProyek||'').toUpperCase()!=='KSO') return [{nama:apn,jenis:'Tunggal',porsi:100}];
  const out=[];
  if(String(p.leadfirm||'').trim()) out.push({nama:String(p.leadfirm).trim(),jenis:'Leadfirm',porsi:Number(p.porsiLeadfirm)||0});
  (p.members||[]).forEach(m=>{if(String(m.nama||'').trim())out.push({nama:String(m.nama).trim(),jenis:'Member',porsi:Number(m.porsi)||0});});
  return out;
}


// Tautan dokumen dan nama yang diinput di dashboard, dipasangkan dengan NIK dari tab APN.
const PERSONNEL_DOCUMENT_HEADERS = ['NIK','NAMA','KTP','NPWP','IJAZAH','SKK','CV','DIUBAH_PADA'];
function personnelDocumentSheet_() {
  const ss = databaseSpreadsheet_();
  if (!ss) throw new Error('Database dashboard tidak tersedia.');
  let sh = ss.getSheetByName('DATA_DOKUMEN_PERSONEL');
  if (!sh) { sh = ss.insertSheet('DATA_DOKUMEN_PERSONEL'); sh.getRange(1,1,1,PERSONNEL_DOCUMENT_HEADERS.length).setValues([PERSONNEL_DOCUMENT_HEADERS]); }
  else if (sh.getLastRow() === 0) sh.getRange(1,1,1,PERSONNEL_DOCUMENT_HEADERS.length).setValues([PERSONNEL_DOCUMENT_HEADERS]);
  return sh;
}
/** Normalisasi nama kolom agar tetap cocok meskipun header memakai tanda baca/spasi berbeda. */
function personnelHeaderKey_(value) {
  return String(value || '').trim().toLowerCase()
    .replace(/[.()\-_\/]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function personnelValueByAliases_(headers, row, aliases) {
  const normalized = (headers || []).map(personnelHeaderKey_);
  for (const alias of aliases) {
    const idx = normalized.indexOf(personnelHeaderKey_(alias));
    if (idx >= 0) return String((row || [])[idx] == null ? '' : (row || [])[idx]).trim();
  }
  return '';
}

/**
 * Membaca identitas dan penugasan dari Administrasi NIK & SPK Personel APN.
 * Kunci pencocokan adalah NIK Personel. Sumber administrasi bersifat read-only;
 * DATA_DOKUMEN_PERSONEL hanya menjadi fallback untuk tautan dokumen tambahan.
 */
/** Normalisasi tautan foto agar tautan berbagi Google Drive dapat dipakai sebagai sumber gambar. */
function personnelImageUrl_(value) {
  let url = String(value || '').trim();
  if (!url) return '';
  // Jika sel hanya berisi ID file Drive, bentuk menjadi URL thumbnail.
  if (/^[A-Za-z0-9_-]{20,}$/.test(url)) return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(url) + '&sz=w800';
  const driveId = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?id=)([A-Za-z0-9_-]{20,})/i);
  if (driveId) return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(driveId[1]) + '&sz=w800';
  // Link foto non-Drive (mis. URL hosting gambar) dipertahankan apa adanya.
  return /^https?:\/\//i.test(url) ? url : '';
}

function getMonitoringPersonnelData() {
  requireAuthenticated_();
  const source = SpreadsheetApp.openById('1WniH92q0YKgsGfh4wZSZuqZUgz2UVfA2aY69ojbBeDU');
  const sheet = source.getSheetByName('APN');
  if (!sheet) throw new Error('Tab APN tidak ditemukan pada spreadsheet Administrasi NIK & SPK APN.');

  const docsSheet = databaseSpreadsheet_().getSheetByName('DATA_DOKUMEN_PERSONEL');
  const docValues = docsSheet ? docsSheet.getDataRange().getValues() : [];
  const docHeaders = (docValues[0] || []).map(v => String(v || '').trim().toUpperCase());
  const di = Object.fromEntries(docHeaders.map((h, i) => [h, i]));
  const docs = new Map();
  docValues.slice(1).forEach(row => {
    const nik = di.NIK === undefined ? '' : String(row[di.NIK] || '').trim();
    if (nik) docs.set(nik, row);
  });

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { records: [], packages: [] };
  const width = Math.max(1, sheet.getLastColumn());
  const sourceRange = sheet.getRange(1, 1, lastRow, width);
  const raw = sourceRange.getValues();
  const display = sourceRange.getDisplayValues();
  const richText = sourceRange.getRichTextValues();
  const formulas = sourceRange.getFormulas();
  const headers = display[0].map(v => String(v || '').trim());
  const normalized = headers.map(personnelHeaderKey_);
  const find = aliases => {
    for (const alias of aliases) {
      const idx = normalized.indexOf(personnelHeaderKey_(alias));
      if (idx >= 0) return idx;
    }
    return -1;
  };
  const ix = {
    no: find(['No.', 'No', 'Nomor']),
    nik: find(['NIK', 'NIK Internal', 'NIK Personel']),
    mobilisasi: find(['Tgl. Mobilisasi', 'Tgl Mobilisasi', 'Tanggal Mobilisasi']),
    paket: find(['Paket', 'Nama Paket', 'Paket Pekerjaan']),
    nama: find(['Nama', 'Nama Personel', 'Nama Lengkap']),
    nikKtp: find(['NIK KTP', 'Nomor KTP', 'No KTP', 'NIK Kartu Tanda Penduduk']),
    ktp: find(['Foto KTP', 'Foto KTP (URL)', 'Foto KTP URL', 'File Foto KTP', 'KTP', 'Foto KTP Personel']),
    phone: find(['Telepon/HP', 'Telepon / HP', 'Telepon', 'No. HP', 'No HP', 'Nomor HP']),
    jabatan: find(['Posisi/Jabatan', 'Jabatan', 'Posisi']),
    noSpk: find(['No SPK', 'Nomor SPK']),
    tanggalSpk: find(['Tanggal SPK', 'Tgl SPK']),
    masaSpk: find(['Masa Berlaku SPK']),
    foto: find(['Foto Personel (URL)', 'Foto Personel', 'URL Foto Personel', 'Foto', 'Pas Foto', 'Foto Tenaga Ahli', 'Link Foto Personel']),
    jenisKelamin: find(['Jenis Kelamin', 'Jenis Kelamin Personel']),
    tempatLahir: find(['Tempat Lahir']),
    tanggalLahir: find(['Tanggal Lahir', 'Tgl Lahir']),
    alamat: find(['Alamat', 'Alamat Lengkap']),
    email: find(['Email', 'Alamat Email']),
    statusPerkawinan: find(['Status Perkawinan', 'Status Pernikahan']),
    npwpNomor: find(['NPWP Wajib Pajak', 'Nomor NPWP', 'NPWP']),
    agama: find(['Agama']),
    pendidikan: find(['Pendidikan Terakhir', 'Pendidikan']),
    jenisPendidikan: find(['Jenis Tempat Pendidikan', 'Jenis Institusi Pendidikan']),
    tanggungan: find(['Tanggungan', 'Jumlah Tanggungan'])
  };
  if (ix.nik < 0 || ix.mobilisasi < 0 || ix.paket < 0) {
    throw new Error('Kolom tab APN harus memuat NIK, Tgl. Mobilisasi, dan Paket.');
  }

  // Nomor HP utama dari tab APN; fallback dari master/penugasan lokal jika kosong.
  const phoneByNik = new Map();
  const addPhoneRows = (sh, nikAliases, phoneAliases) => {
    if (!sh || sh.getLastRow() < 2) return;
    const rows = sh.getDataRange().getDisplayValues();
    const hs = rows[0].map(v => String(v || '').trim());
    const findLocal = aliases => {
      const h = hs.map(personnelHeaderKey_);
      for (const a of aliases) { const i = h.indexOf(personnelHeaderKey_(a)); if (i >= 0) return i; }
      return -1;
    };
    const ni = findLocal(nikAliases), pi = findLocal(phoneAliases);
    if (ni < 0 || pi < 0) return;
    rows.slice(1).forEach(row => {
      const key = String(row[ni] || '').trim(), phone = String(row[pi] || '').trim();
      if (key && phone && !phoneByNik.has(key)) phoneByNik.set(key, phone);
    });
  };
  if (ix.phone >= 0) display.slice(1).forEach(row => {
    const key = String(row[ix.nik] || '').trim(), phone = String(row[ix.phone] || '').trim();
    if (key && phone) phoneByNik.set(key, phone);
  });
  const dbSs = databaseSpreadsheet_();
  if (dbSs) {
    addPhoneRows(dbSs.getSheetByName('DATA_PERSONEL'), ['NIK'], ['NO_HP', 'NO HP', 'NOMOR HP', 'TELEPON/HP']);
    addPhoneRows(dbSs.getSheetByName('PENUGASAN_PERSONEL'), ['NIK', 'NIK_INTERNAL'], ['NO_HP', 'NO HP', 'NOMOR HP', 'TELEPON/HP']);
  }

  const records = raw.slice(1).map((row, index) => {
    if(!String(row[ix.nik] || "").trim())return null;
    const shown = display[index + 1] || [];
    const nik = String(row[ix.nik] || '').trim();
    const saved = docs.get(nik) || [];
    const savedValue = key => di[key] === undefined ? '' : String(saved[di[key]] || '').trim();
    const value = col => col < 0 ? '' : String(shown[col] == null ? '' : shown[col]).trim();
    const sourceKtp = value(ix.ktp);
    let fotoPersonel = '';
    if (ix.foto >= 0) {
      const rich = richText[index + 1] && richText[index + 1][ix.foto];
      if (rich) {
        fotoPersonel = String(rich.getLinkUrl() || '').trim();
        if (!fotoPersonel && rich.getRuns) {
          const runs = rich.getRuns();
          for (let ri = 0; ri < runs.length && !fotoPersonel; ri++) fotoPersonel = String(runs[ri].getLinkUrl() || '').trim();
        }
      }
      if (!fotoPersonel) fotoPersonel = value(ix.foto);
      if (!fotoPersonel && formulas[index + 1] && formulas[index + 1][ix.foto]) {
        const match = formulas[index + 1][ix.foto].match(/(?:https?:\/\/[^\"']+|drive\.google\.com\/[^\"']+)/i);
        if (match) fotoPersonel = match[0];
      }
      fotoPersonel = personnelImageUrl_(fotoPersonel);
    }
    return {
      no: ix.no >= 0 && value(ix.no) ? value(ix.no) : String(index + 1),
      nik: nik,
      nama: value(ix.nama) || savedValue('NAMA'),
      nikKtp: value(ix.nikKtp),
      paket: value(ix.paket),
      jabatan: value(ix.jabatan),
      noHp: phoneByNik.get(nik) || '',
      tanggalMobilisasi: value(ix.mobilisasi),
      noSpk: value(ix.noSpk),
      tanggalSpk: value(ix.tanggalSpk),
      masaBerlakuSpk: value(ix.masaSpk),
      fotoPersonel: fotoPersonel,
      ktp: sourceKtp || savedValue('KTP'),
      ktpSource: !!sourceKtp,
      jenisKelamin: value(ix.jenisKelamin),
      tempatLahir: value(ix.tempatLahir),
      tanggalLahir: value(ix.tanggalLahir),
      alamat: value(ix.alamat),
      email: value(ix.email),
      statusPerkawinan: value(ix.statusPerkawinan),
      agama: value(ix.agama),
      npwpNomor: value(ix.npwpNomor),
      pendidikanTerakhir: value(ix.pendidikan),
      jenisTempatPendidikan: value(ix.jenisPendidikan),
      tanggungan: value(ix.tanggungan),
      npwp: savedValue('NPWP'),
      ijazah: savedValue('IJAZAH'),
      skk: savedValue('SKK'),
      cv: savedValue('CV')
    };
  });
  const packages = [...new Set(records.filter(Boolean).map(r => r.paket).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
  return { records:records.filter(Boolean), packages };
}

function savePersonnelDocument(data) {
  requireAdmin_();
  if (!data) throw new Error('Data personel tidak ditemukan.');
  const nik = String(data.nik||'').trim(), field = String(data.field||'').trim().toUpperCase(), value = String(data.value||'').trim();
  if (!nik) throw new Error('NIK tidak ditemukan.');
  if (!['KTP','NPWP','IJAZAH','SKK','CV'].includes(field)) throw new Error('Identitas personel bersumber dari Administrasi NIK & SPK dan tidak dapat diedit dari Database Produksi.');
  if (field !== 'NAMA' && value && !/^https:\/\//i.test(value)) throw new Error('Masukkan tautan HTTPS untuk dokumen.');
  const sh = personnelDocumentSheet_(), values = sh.getDataRange().getValues(), headers = values[0].map(v=>String(v||'').trim().toUpperCase()), ix = Object.fromEntries(headers.map((h,i)=>[h,i]));
  let rowindex = values.findindex((r,i)=>i>0&&String(r[ix.NIK]||'').trim()===nik);
  let row = rowindex>0?values[rowindex].slice():Array(headers.length).fill('');
  row[ix.NIK]=nik; row[ix[field]]=value; row[ix.DIUBAH_PADA]=new Date();
  if(rowindex>0) sh.getRange(rowindex+1,1,1,headers.length).setValues([row]); else sh.appendRow(row);
  return {ok:true,message:'Data personel berhasil disimpan.'};
}



/* ==================== REALISASI BIAYA PROYEK ==================== */

/** RBP terbaru terpisah per paket dan jenis, untuk pembanding dengan cakupan biaya yang sama. */
function getRealizationData() {
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{return getRealizationData_();}finally{lock.releaseLock();}
}
function getRealizationData_() {
  const ss=requireReadSheets_(['projects','rbp','realization']),projects=readProjects_();
  const byId=new Map(projects.map(p=>[String(p.id),p])),byCode=new Map(projects.map(p=>[String(p.kode),p]));
  const rv=ss.getSheetByName(APP_CONFIG.sheets.rbp).getDataRange().getValues();
  const ri=Object.fromEntries(rv[0].map((x,i)=>[String(x||'').trim(),i]));
  const required=['ID_RBP','ID_PAKET','JENIS_RBP','REVISI','NILAI_RBP'];
  if(required.some(k=>ri[k]===undefined))throw new Error('Header DATA_RBP tidak lengkap.');
  const latest=new Map();
  rv.slice(1).forEach(row=>{
    const id=String(row[ri.ID_PAKET]||''),p=byId.get(id),jenis=String(row[ri.JENIS_RBP]||'').trim().toUpperCase();
    if(!row[ri.ID_RBP]||!p||!['RBP_GLOBAL','RBP_APN'].includes(jenis))return;
    if(jenis==='RBP_GLOBAL'&&String(p.statusProyek).toUpperCase()!=='KSO')return;
    const key=id+'|'+jenis,revision=Number(row[ri.REVISI])||1,changed=row[ri.DIUBAH_PADA] instanceof Date?row[ri.DIUBAH_PADA].getTime():0,prior=latest.get(key),raw=row[ri.NILAI_RBP];
    const nilai=raw!==''&&raw!==null&&raw!==undefined&&Number.isFinite(Number(raw))&&Number(raw)>=0?Number(raw):null;
    if(!prior||revision>prior.revision||(revision===prior.revision&&changed>=prior.changed))latest.set(key,{idPaket:id,kode:p.kode,nama:p.nama,jenis,revision,nilai,changed});
  });
  const budgets=[...latest.values()].map(({changed,...v})=>v);
  // Legacy shape stays compatible with the dashboard: only one basis per project.
  const plans=projects.map(p=>{const jenis=String(p.statusProyek).toUpperCase()==='KSO'?'RBP_GLOBAL':'RBP_APN',b=latest.get(String(p.id)+'|'+jenis);return {idPaket:p.id,kode:p.kode,nama:p.nama,jenis,nilai:b&&b.nilai!==null?b.nilai:0,hasRbp:!!b&&b.nilai!==null};});
  const values=ss.getSheetByName(APP_CONFIG.sheets.realization).getDataRange().getValues(),ix=Object.fromEntries(values[0].map((x,i)=>[String(x||'').trim(),i]));
  if(['ID_REALISASI','KODE_PAKET','NILAI_PENGELUARAN','JENIS_BIAYA','PERUSAHAAN'].some(k=>ix[k]===undefined))throw new Error('Header DATA_REALISASI_BIAYA tidak lengkap.');
  const records=values.slice(1).filter(r=>r[ix.ID_REALISASI]).map(r=>{
    const storedId=String(r[ix.ID_PAKET]||''),storedCode=String(r[ix.KODE_PAKET]||''),p=storedId?byId.get(storedId):byCode.get(storedCode);
    const date=r[ix.TANGGAL_TRANSAKSI],tanggal=formatDate_(date)||(/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))?String(date):'');
    return {id:String(r[ix.ID_REALISASI]),idPaket:p?String(p.id):storedId,kode:p?p.kode:storedCode,nama:p?p.nama:String(r[ix.NAMA_PAKET]||''),tanggal,kategori:String(r[ix.KATEGORI]||''),jenisBiaya:String(r[ix.JENIS_BIAYA]||''),perusahaan:String(r[ix.PERUSAHAAN]||''),uraian:String(r[ix.URAIAN]||''),penerima:String(r[ix.PENERIMA]||''),nilai:Number(r[ix.NILAI_PENGELUARAN])||0,buktiUrl:String(r[ix.URL_BUKTI]||''),catatan:String(r[ix.CATATAN]||''),requestId:ppdLink_(r[ix.ID_REALISASI])?.requestId||'',paymentReference:ppdLink_(r[ix.ID_REALISASI])?.reference||'',createdAt:formatDateTime_(r[ix.DIBUAT_PADA]),user:String(r[ix.PENGGUNA]||'')};
  });
  return {projects,plans,budgets,records};
}

function saveRealization(data) {
  requireAdmin_();
  if(ppdLinked_(data?.id))throw new Error('Pembayaran pengajuan tidak dapat diedit sebagai realisasi manual.');
  setupDatabase();
  if (!data) throw new Error('Data realisasi tidak ditemukan.');
  const kode = String(data.kode||'').trim();
  const tanggal = String(data.tanggal||'').trim();
  const kategori = String(data.kategori||'').trim();
  const jenisBiaya = String(data.jenisBiaya||'').trim().toUpperCase();
  const perusahaan = String(data.perusahaan||'').trim();
  const uraian = String(data.uraian||'').trim();
  const nilai = Number(data.nilai);
  if (!kode) throw new Error('Pilih paket pekerjaan.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || isNaN(new Date(tanggal+'T00:00:00Z').getTime()) || new Date(tanggal+'T00:00:00Z').toISOString().slice(0,10)!==tanggal) throw new Error('Tanggal transaksi tidak valid.');
  if (!['500 - Biaya Pegawai','501 - Biaya Material','502 - Biaya Perjalanan','503 - Biaya Peralatan','504 - Biaya Setempat','505 - Biaya Pihak Ketiga','506 - Biaya Jaminan & Bunga Bang','507 - Biaya Umum'].includes(kategori)) throw new Error('Kategori pengeluaran tidak valid.');
  if (!['KSO','APN'].includes(jenisBiaya)) throw new Error('Jenis biaya wajib dipilih: KSO atau APN.');
  if (!perusahaan) throw new Error('Perusahaan wajib dipilih.');
  if (!uraian) throw new Error('Uraian pengeluaran wajib diisi.');
  if (!isFinite(nilai) || nilai <= 0) throw new Error('Nilai pengeluaran harus lebih besar dari nol.');
  const proof = String(data.buktiUrl||'').trim();
  if (proof && !/^https:\/\//i.test(proof)) throw new Error('Link bukti harus menggunakan HTTPS.');

  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const ss = databaseSpreadsheet_();
    const project = readProjects_().find(p=>String(p.kode)===kode);
    if (!project) throw new Error('Paket pekerjaan tidak ditemukan.');
    if (jenisBiaya === 'KSO' && String(project.statusProyek||'').toUpperCase() !== 'KSO') throw new Error('Jenis biaya KSO hanya berlaku untuk paket KSO.');
    const norm=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const apn=n=>norm(n).includes('agrinaspangan');
    if (jenisBiaya === 'APN' && !apn(perusahaan)) throw new Error('Untuk jenis biaya APN, pilih PT. Agrinas Pangan Nusantara (Persero).');
    if (jenisBiaya === 'KSO' && apn(perusahaan)) throw new Error('Biaya perusahaan Agrinas harus menggunakan jenis biaya APN.');
    const sh = ss.getSheetByName(APP_CONFIG.sheets.realization);
    const all = sh.getDataRange().getValues(), headers = all[0].map(String);
    const ix = Object.fromEntries(headers.map((x,i)=>[x,i]));
    const id = String(data.id||'').trim() || Utilities.getUuid();
    const rowindex = all.findindex((r,i)=>i>0 && String(r[ix.ID_REALISASI])===id);
    if(data.id&&rowindex<1)throw new Error('Transaksi tidak ditemukan. Sinkronkan data terlebih dahulu.');
    const oldRow=rowindex>0?all[rowindex]:null;
    if(jenisBiaya==='KSO'){
      const names=[project.leadfirm,...(project.members||[]).map(m=>m.nama)].filter(n=>n&&!apn(n));
      const unchanged=oldRow&&(String(oldRow[ix.ID_PAKET]||'')===String(project.id)||(!oldRow[ix.ID_PAKET]&&String(oldRow[ix.KODE_PAKET]||'')===kode))&&String(oldRow[ix.JENIS_BIAYA]||'').toUpperCase()==='KSO'&&norm(oldRow[ix.PERUSAHAAN])===norm(perusahaan);
      if(!unchanged&&!names.some(n=>norm(n)===norm(perusahaan)))throw new Error('Perusahaan bukan member/leadfirm non-APN pada paket ini.');
    }
    const now = new Date(), created = oldRow ? oldRow[ix.DIBUAT_PADA] : now;
    const obj = {
      ID_REALISASI:id, ID_PAKET:project.id, KODE_PAKET:project.kode, NAMA_PAKET:project.nama,
      TANGGAL_TRANSAKSI:parseDate_(tanggal), KATEGORI:kategori, JENIS_BIAYA:jenisBiaya, PERUSAHAAN:perusahaan, URAIAN:uraian,
      PENERIMA:String(data.penerima||''), NILAI_PENGELUARAN:nilai, URL_BUKTI:proof,
      CATATAN:String(data.catatan||''), DIBUAT_PADA:created, DIUBAH_PADA:now,
      PENGGUNA:Session.getActiveUser().getEmail()||''
    };
    if(oldRow){
      if(data.buktiUrl===undefined)delete obj.URL_BUKTI;
      // Tulis hanya kolom milik formulir; bukti lama dan kolom tambahan tetap utuh.
      let start=-1,block=[];
      const flush=()=>{if(start>=0){sh.getRange(rowindex+1,start+1,1,block.length).setValues([block]);start=-1;block=[];}};
      headers.forEach((h,i)=>{if(Object.prototype.hasOwnProperty.call(obj,h)&&obj[h]!==undefined){if(start<0)start=i;block.push(obj[h]);}else flush();});flush();
    }else sh.appendRow(headers.map(k=>obj[k]!==undefined?obj[k]:''));

    logActivity_(rowindex>0?'UBAH REALISASI BIAYA':'TAMBAH REALISASI BIAYA',project.id,project.nama+' - '+nilai);
    return {ok:true,message:rowindex>0?'Realisasi biaya berhasil diperbarui.':'Realisasi biaya berhasil disimpan.'};
  } finally { lock.releaseLock(); }
}

function deleteRealization(id) {
  requireAdmin_();
  id = String(id||'').trim();
  if(ppdLinked_(id))throw new Error('Pembayaran pengajuan tidak dapat dihapus sebagai realisasi manual.');
  if (!id) throw new Error('ID realisasi tidak ditemukan.');
  setupDatabase();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = databaseSpreadsheet_().getSheetByName(APP_CONFIG.sheets.realization);
    const values = sh.getDataRange().getValues();
    const ix = Object.fromEntries(values[0].map((h,i)=>[String(h),i]));
    const rowindex = values.findindex((r,i)=>i>0 && String(r[ix.ID_REALISASI])===id);
    if (rowindex<1) throw new Error('Data realisasi tidak ditemukan.');
    const kode = String(values[rowindex][ix.KODE_PAKET]||'');
    sh.deleteRow(rowindex+1);
    logActivity_('HAPUS REALISASI BIAYA',id,kode);
    return {ok:true,message:'Realisasi biaya berhasil dihapus.'};
  } finally { lock.releaseLock(); }
}
/**
 * PATCH MONITORING DOKUMEN - DATABASE PRODUKSI BARU
 * Tempelkan SELURUH isi file ini di bagian PALING BAWAH Code.gs yang sedang dipakai.
 * Tidak mengubah header DATA_DOKUMEN dan tidak menghapus arsip lama.
 */

const DOC_ARCHIVE_CONFIG_ = {
  folderProperty: 'DATABASE_PRODUKSI_DOCUMENT_FOLDER_ID',
  folderName: 'DATABASE PRODUKSI - ARSIP DOKUMEN',
  maxBytes: 1024 * 1024 * 1024,
  allowedTypes: ['Kontrak','Kontrak Add','SPMK','Tagihan','Backup Invoice','Dokumen Pendukung Lainnya']
};

/** Data untuk kartu ringkasan, filter paket, dan tabel dokumen. Read-only untuk Viewer. */
function getMonitoringDocuments() {
  requireReadSheets_(['projects', 'documents']);
  const ss = databaseSpreadsheet_();
  const sh = ss.getSheetByName(APP_CONFIG.sheets.documents);
  const values = sh.getDataRange().getValues();
  const headers = values.length ? values[0].map(String) : [];
  const ix = Object.fromEntries(headers.map((h,i)=>[h,i]));
  const projects = readProjects_().map(p=>({kode:String(p.kode||''),nama:String(p.nama||'')}));
  const projectMap = Object.fromEntries(projects.map(p=>[p.kode,p.nama]));
  const records = values.slice(1).filter(r=>r[ix.ID_DOKUMEN]).map(r=>{
    const kode = String(r[ix.KODE_PAKET]||'');
    return {
      id:String(r[ix.ID_DOKUMEN]||''),
      idPaket:String(r[ix.ID_PAKET]||''),
      kode:kode,
      paket:projectMap[kode] || String(r[ix.NAMA_PAKET]||''),
      jenis:String(r[ix.JENIS_DOKUMEN]||''),
      nama:String(r[ix.NAMA_DOKUMEN]||''),
      nomor:String(r[ix.NOMOR_DOKUMEN]||''),
      tanggal:formatDate_(r[ix.TANGGAL_DOKUMEN]),
      url:String(r[ix.URL_FILE]||''),
      status:String(r[ix.STATUS_DOKUMEN]||'Aktif'),
      keterangan:String(r[ix.KETERANGAN]||''),
      diunggah:formatDateTime_(r[ix.DIUNGGAH_PADA])
    };
  }).filter(x=>x.status.toLowerCase()!=='dihapus');
  records.sort((a,b)=>String(b.diunggah).localeCompare(String(a.diunggah)));
  return {projects:projects,records:records};
}

/** Folder arsip dibuat sekali dan ID-nya disimpan; folder/file lama tidak disentuh. */
function documentArchiveFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(DOC_ARCHIVE_CONFIG_.folderProperty);
  if (savedId) {
    try { return DriveApp.getFolderById(savedId); } catch (e) {
      throw new Error('Folder arsip dokumen yang tersimpan tidak dapat diakses. Periksa izin Google Drive atau properti '+DOC_ARCHIVE_CONFIG_.folderProperty+'.');
    }
  }
  const folder = DriveApp.createFolder(DOC_ARCHIVE_CONFIG_.folderName);
  props.setProperty(DOC_ARCHIVE_CONFIG_.folderProperty,folder.getId());
  return folder;
}

/** Memulai Google Drive Resumable Upload. */
function beginProjectDocumentUpload(meta) {
  requireAdmin_();
  if (!meta) throw new Error('Informasi dokumen tidak ditemukan.');
  const kode = String(meta.kode||'').trim();
  const jenis = String(meta.jenis||'').trim();
  const name = String(meta.name||'').trim();
  const mime = String(meta.mime||'application/octet-stream').trim();
  const total = Number(meta.totalBytes);
  if (!kode) throw new Error('Pilih paket pekerjaan.');
  if (DOC_ARCHIVE_CONFIG_.allowedTypes.indexOf(jenis)<0) throw new Error('Jenis dokumen tidak valid.');
  if (!name) throw new Error('Nama file tidak valid.');
  if (!Number.isFinite(total) || total<=0 || total>DOC_ARCHIVE_CONFIG_.maxBytes) throw new Error('Ukuran file harus lebih dari 0 dan maksimal 1 GB.');
  const project = readProjects_().find(p=>String(p.kode)===kode);
  if (!project) throw new Error('Paket pekerjaan tidak ditemukan.');

  const folder = documentArchiveFolder_();
  const metadata = {name:name, mimeType:mime, parents:[folder.getId()], description:'Arsip '+jenis+' | '+kode+' | '+String(meta.keterangan||'')};
  const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,webViewLink';
  const response = UrlFetchApp.fetch(url,{
    method:'post',
    contentType:'application/json; charset=UTF-8',
    payload:JSON.stringify(metadata),
    headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken(),'X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(total)},
    muteHttpExceptions:true
  });
  const codeResp = response.getResponseCode();
  const headers = response.getAllHeaders();
  const sessionUrl = headers.Location || headers.location;
  if (codeResp<200 || codeResp>=300 || !sessionUrl) throw new Error('Google Drive gagal memulai upload (HTTP '+codeResp+'): '+response.getContentText().slice(0,500));
  return {ok:true,sessionUrl:String(sessionUrl)};
}

/** Mengirim satu potongan file ke sesi resumable Google Drive. */
function uploadProjectDocumentChunk(sessionUrl, base64, start, end, total) {
  requireAdmin_();
  const url=String(sessionUrl||''),s=Number(start),e=Number(end),t=Number(total),probe=s===-1&&e===-1;
  if(!/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?uploadType=resumable(?:&[^#]*)?$/.test(url))throw new Error('Sesi upload tidak valid.');
  if(!Number.isSafeInteger(t)||t<=0||t>DOC_ARCHIVE_CONFIG_.maxBytes||(!probe&&(!Number.isInteger(s)||!Number.isInteger(e)||s<0||e<s||e>=t||e-s+1>8*1024*1024)))throw new Error('Rentang upload tidak valid.');
  const bytes=probe?[]:Utilities.base64Decode(String(base64||''));
  if(!probe&&bytes.length!==e-s+1)throw new Error('Ukuran potongan tidak sesuai.');
  const response=UrlFetchApp.fetch(url,{method:'put',contentType:'application/octet-stream',payload:probe?'':bytes,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken(),'Content-Range':probe?'bytes */'+t:'bytes '+s+'-'+e+'/'+t},muteHttpExceptions:true,followRedirects:false});
  const rc=response.getResponseCode();
  if(rc===308){const hs=response.getAllHeaders(),range=Object.keys(hs).find(k=>k.toLowerCase()==='range'),m=String(range?hs[range]:'').match(/bytes=0-(\d+)/);return {ok:true,complete:false,next:m?Number(m[1])+1:0};}
  if(rc===200||rc===201){const f=JSON.parse(response.getContentText()||'{}');if(!f.id)throw new Error('ID file tidak tersedia.');return {ok:true,complete:true,fileId:String(f.id),next:t};}
  throw new Error('Google Drive HTTP '+rc+' : '+response.getContentText().slice(0,300));
}

/** Simpan metadata setelah file benar-benar selesai masuk ke Drive. */
function finalizeProjectDocumentUpload(meta) {
  requireAdmin_();
  if (!meta) throw new Error('Metadata dokumen tidak ditemukan.');
  const kode=String(meta.kode||'').trim(), jenis=String(meta.jenis||'').trim(), fileId=String(meta.fileId||'').trim();
  if (!kode || DOC_ARCHIVE_CONFIG_.allowedTypes.indexOf(jenis)<0 || !fileId) throw new Error('Data akhir upload tidak lengkap.');
  const project=readProjects_().find(p=>String(p.kode)===kode);
  if (!project) throw new Error('Paket pekerjaan tidak ditemukan.');
  const file=DriveApp.getFileById(fileId);
  const folder=documentArchiveFolder_();
  // Pastikan file berada di folder arsip aplikasi tanpa mengubah file lain.
  file.moveTo(folder);
  const lock=LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh=databaseSpreadsheet_().getSheetByName(APP_CONFIG.sheets.documents);
    const values=sh.getDataRange().getValues(), headers=values[0].map(String), ix=Object.fromEntries(headers.map((h,i)=>[h,i]));
    const now=new Date();
    const used=values.slice(1).filter(r=>String(r[ix.KODE_PAKET]||'')===kode && String(r[ix.JENIS_DOKUMEN]||'')===jenis)
      .map(r=>{const m=String(r[ix.NOMOR_DOKUMEN]||'').match(/\/(\d{3,})$/);return m?Number(m[1]):0;});
    const nomor=jenis+'/'+kode+'/'+String(Math.max(0,...used)+1).padStart(3,'0');
    const url='https://drive.google.com/file/d/'+fileId+'/view';
    const obj={ID_DOKUMEN:Utilities.getUuid(),ID_PAKET:project.id,KODE_PAKET:kode,JENIS_DOKUMEN:jenis,NAMA_DOKUMEN:file.getName(),NOMOR_DOKUMEN:nomor,TANGGAL_DOKUMEN:now,URL_FILE:url,STATUS_DOKUMEN:'Aktif',KETERANGAN:String(meta.keterangan||''),DIUNGGAH_PADA:now,PENGGUNA:Session.getActiveUser().getEmail()||''};
    sh.appendRow(headers.map(h=>obj[h]!==undefined?obj[h]:''));
    if (typeof logActivity_==='function') logActivity_('UPLOAD DOKUMEN',project.id,jenis+' - '+file.getName());
    return {ok:true,id:obj.ID_DOKUMEN,nomor:nomor,url:url,message:'Dokumen berhasil disimpan.'};
  } finally { lock.releaseLock(); }
}

/** Hapus satu baris arsip dan pindahkan hanya file terkait ke sampah Drive. */
function deleteProjectDocument(id) {
  requireAdmin_();
  id=String(id||'').trim();
  if (!id) throw new Error('ID dokumen tidak ditemukan.');
  setupDatabase();
  const lock=LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh=databaseSpreadsheet_().getSheetByName(APP_CONFIG.sheets.documents);
    const values=sh.getDataRange().getValues(), headers=values[0].map(String), ix=Object.fromEntries(headers.map((h,i)=>[h,i]));
    const row=values.findindex((r,i)=>i>0&&String(r[ix.ID_DOKUMEN])===id);
    if (row<1) throw new Error('Arsip dokumen tidak ditemukan.');
    const url=String(values[row][ix.URL_FILE]||'');
    const match=url.match(/[-\w]{25,}/);
    if (match) { try { DriveApp.getFileById(match[0]).setTrashed(true); } catch(e) { throw new Error('File Drive tidak dapat dipindahkan ke sampah. Baris arsip belum dihapus: '+e.message); } }
    sh.deleteRow(row+1);
    if (typeof logActivity_==='function') logActivity_('HAPUS DOKUMEN',id,'Arsip dokumen dihapus');
    return {ok:true,message:'Arsip dokumen dan file Drive berhasil dihapus.'};
  } finally { lock.releaseLock(); }
}

/* ==================== PROJECT COST & PAYMENT MANAGEMENT ==================== */
// One payment = one existing realization row. Request payment status derives
// from that ledger, so no duplicate write or inconsistent paid balance.
const PPD_PREFIX_='REQPAY|';
const PPD_CATEGORIES_=['500 - Biaya Pegawai','501 - Biaya Material','502 - Biaya Perjalanan','503 - Biaya Peralatan','504 - Biaya Setempat','505 - Biaya Pihak Ketiga','506 - Biaya Jaminan & Bunga Bang','507 - Biaya Umum'];

function ppdLinked_(id){return String(id||'').trim().startsWith(PPD_PREFIX_);}
function ppdLink_(id){if(!ppdLinked_(id))return null;const a=String(id).split('|');if(a.length!==3)return null;try{return {requestId:a[1],reference:decodeURIComponent(a[2])};}catch(e){return null;}}
function ppdDate_(v){const t=String(v||'').trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(t)||isNaN(new Date(t+'T00:00:00Z'))||new Date(t+'T00:00:00Z').toISOString().slice(0,10)!==t)throw new Error('Tanggal tidak valid.');return t;}
function ppdMoney_(v){const n=Number(v);if(!Number.isSafeInteger(n)||n<=0)throw new Error('Nominal harus bilangan rupiah bulat positif.');return n;}
function ppdText_(v,max,required){const t=String(v||'').trim();if((required&&!t)||t.length>max)throw new Error('Data teks wajib dilengkapi dan panjang maksimal '+max+' karakter.');return t;}
function ppdCell_(v){return typeof v==='string'&&/^[=+@-]/.test(v)?"'"+v:v;}
function ppdUrl_(v,required){const s=ppdText_(v,2000,required);if(s&&!/^https:\/\/[^\s]+$/i.test(s))throw new Error('Gunakan link HTTPS yang valid.');return s;}
function ppdNorm_(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function ppdApn_(s){return ppdNorm_(s).includes('agrinaspangan');}
function ppdAudit_(user,action,note){return {action,at:Utilities.formatDate(new Date(),APP_CONFIG.timezone,'yyyy-MM-dd HH:mm'),user:user.email,note:String(note||'')};}
function ppdLoad_(){
 const ss=requireReadSheets_(['projects','rbp','realization','paymentRequests']);
 const sh=ss.getSheetByName(APP_CONFIG.sheets.paymentRequests),all=sh.getDataRange().getValues(),headers=all[0].map(String),ix=Object.fromEntries(headers.map((h,i)=>[h,i]));
 if(PPD_HEADERS_.some(h=>ix[h]===undefined))throw new Error('Header DATA_PENGAJUAN_DANA tidak lengkap. Jalankan setupPaymentRequests().');
 const data=getRealizationData_(),byId=new Map(data.projects.map(p=>[String(p.id),p])),payments=new Map();
 data.records.forEach(r=>{const link=ppdLink_(r.id);if(!link)return;if(!payments.has(link.requestId))payments.set(link.requestId,[]);payments.get(link.requestId).push({...r,reference:link.reference});});
 const requests=all.slice(1).map((r,i)=>{
  if(!r[ix.ID_PENGAJUAN])return null;const g=h=>r[ix[h]],id=String(g('ID_PENGAJUAN')),p=byId.get(String(g('ID_PAKET'))),ledger=payments.get(id)||[],paid=ledger.reduce((s,x)=>s+x.nilai,0),nilai=Number(g('NILAI_PENGAJUAN'))||0,approval=String(g('STATUS_APPROVAL'));let history;
  try{history=JSON.parse(String(g('RIWAYAT_JSON')||'[]'));if(!Array.isArray(history))throw new Error();}catch(e){throw new Error('Riwayat pengajuan '+g('NOMOR_PENGAJUAN')+' tidak valid.');}
  return {id,nomor:String(g('NOMOR_PENGAJUAN')),idPaket:String(g('ID_PAKET')),kode:p?p.kode:String(g('KODE_PAKET')),nama:p?p.nama:String(g('NAMA_PAKET')),tanggal:formatDate_(g('TANGGAL_PENGAJUAN'))||String(g('TANGGAL_PENGAJUAN')||''),jenisBiaya:String(g('JENIS_BIAYA')),perusahaan:String(g('PERUSAHAAN')),kategori:String(g('KATEGORI')),uraian:String(g('URAIAN')),penerima:String(g('PENERIMA')),nilai,documentUrl:String(g('URL_DOKUMEN')||''),catatan:String(g('CATATAN')||''),approval,version:Number(g('VERSI'))||1,history,paid,remaining:Math.max(0,nilai-paid),status:approval==='DELETED'?'DELETED':paid>0?(paid>=nilai?'PAID':'PARTIAL'):approval,payments:ledger,row:i+2};
 }).filter(Boolean);
 return {ss,sh,headers,requests,data};
}
function setupPaymentRequests(){
 requireAdmin_();const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{const ss=databaseSpreadsheet_();if(!ss)throw new Error('Spreadsheet database tidak ditemukan.');const result=ensureSheetSafe_(ss,APP_CONFIG.sheets.paymentRequests,PPD_HEADERS_);SpreadsheetApp.flush();return {ok:true,created:result.created,message:'Sheet pengajuan dana siap.'};}finally{lock.releaseLock();}
}
function getPaymentRequests(){
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const x=ppdLoad_();
  return {projects:x.data.projects,budgets:x.data.budgets,records:x.data.records,requests:x.requests.filter(r=>r.approval!=='DELETED').map(({row,...r})=>r)};
 }finally{lock.releaseLock();}
}
function ppdBudget_(x,r){
 const p=x.data.projects.find(p=>String(p.id)===r.idPaket);if(!p)return [{label:'Paket tidak tersedia.',value:null}];
 const kso=String(p.statusProyek).toUpperCase()==='KSO',types=kso?(r.jenisBiaya==='APN'?['RBP_APN','RBP_GLOBAL']:['RBP_GLOBAL']):['RBP_APN'];
 return types.map(jenis=>{
  const b=x.data.budgets.find(b=>String(b.idPaket)===r.idPaket&&b.jenis===jenis);
  const scope=t=>String(t.idPaket)===r.idPaket&&(jenis==='RBP_GLOBAL'||t.jenisBiaya==='APN');
  const actual=x.data.records.filter(scope).reduce((s,t)=>s+t.nilai,0);
  const outstanding=x.requests.filter(t=>t.id!==r.id&&scope(t)&&['SUBMITTED','VERIFIED','APPROVED'].includes(t.approval)).reduce((s,t)=>s+t.remaining,0);
  const value=b&&b.nilai!==null?b.nilai:null,projected=actual+outstanding+r.remaining;
  return {label:jenis==='RBP_GLOBAL'?'RBP Global (seluruh perusahaan)':'RBP APN',value,actual,outstanding,projected,warning:value===null?'Basis belum tersedia':projected>value?'Melebihi RBP':value>0&&projected>=.8*value?'Waspada ≥ 80%':'Terkendali'};
 });
}
function ppdObject_(x,r,fields){
 // Only current request fields changed; preserve any future supplementary data.
 let start=-1,block=[];const flush=()=>{if(start>=0){x.sh.getRange(r.row,start+1,1,block.length).setValues([block]);start=-1;block=[];}};
 x.headers.forEach((h,i)=>{if(Object.prototype.hasOwnProperty.call(fields,h)){if(start<0)start=i;block.push(ppdCell_(fields[h]));}else flush();});flush();
}
function ppdHistory_(r,event){const history=[...(r?.history||[]),event],s=JSON.stringify(history);if(s.length>45000)throw new Error('Riwayat pengajuan terlalu panjang.');return s;}
// V2.9: paid requests are editable; linked payment rows and soft-delete protection remain.
function ppdCanEdit_(r){
 return !!r&&['DRAFT','SUBMITTED','VERIFIED','APPROVED','REJECTED'].includes(r.approval)&&Array.isArray(r.payments)&&Number.isSafeInteger(r.paid)&&r.paid>=0;
}
function ppdCanDelete_(r){
 return ppdCanEdit_(r)&&r.paid===0&&r.payments.length===0;
}
function ppdEditedApproval_(r,row,submit){
 if(!r||r.payments.length===0)return submit||(r&&r.approval!=='DRAFT')?'SUBMITTED':'DRAFT';
 if(row.NILAI_PENGAJUAN===r.paid)return 'APPROVED'; // nothing remains to authorize
 const attributionChanged=String(row.ID_PAKET)!==r.idPaket||row.JENIS_BIAYA!==r.jenisBiaya||ppdNorm_(row.PERUSAHAAN)!==ppdNorm_(r.perusahaan)||row.KATEGORI!==r.kategori;
 // Never authorize an increase or a change in accounting allocation automatically.
 return r.approval==='APPROVED'&&row.NILAI_PENGAJUAN<=r.nilai&&!attributionChanged?'APPROVED':'SUBMITTED';
}
function ppdWriteBlocks_(sh,row,headers,fields){
 // Snapshot only touched cells; preserve any untouched columns and existing formulas.
 const blocks=[];let start=-1,items=[];
 const flush=()=>{if(start<0)return;const range=sh.getRange(row,start+1,1,items.length),old=range.getValues()[0],formulas=range.getFormulas()[0];
  blocks.push({range,before:old.map((v,i)=>formulas[i]||ppdCell_(v)),after:items.slice()});start=-1;items=[];};
 headers.forEach((h,i)=>{if(Object.prototype.hasOwnProperty.call(fields,h)){if(start<0)start=i;items.push(ppdCell_(fields[h]));}else flush();});flush();
 return blocks;
}
function ppdCommitEdit_(x,r,row){
 // Validate every linked row before any write; edit only accounting attribution, not the payment itself.
 const blocks=[],linked=r.payments;
 if(linked.length){
  const sh=x.ss.getSheetByName(APP_CONFIG.sheets.realization),all=sh.getDataRange().getValues(),headers=all[0].map(String),ix=Object.fromEntries(headers.map((h,i)=>[h,i]));
  const fields={ID_PAKET:row.ID_PAKET,KODE_PAKET:row.KODE_PAKET,NAMA_PAKET:row.NAMA_PAKET,JENIS_BIAYA:row.JENIS_BIAYA,PERUSAHAAN:row.PERUSAHAAN,KATEGORI:row.KATEGORI,URAIAN:row.URAIAN,PENERIMA:row.PENERIMA};
  if(['ID_REALISASI','NILAI_PENGELUARAN','DIUBAH_PADA',...Object.keys(fields)].some(k=>ix[k]===undefined))throw new Error('Header realisasi belum lengkap; perubahan dibatalkan.');
  const ids=new Map(linked.map(p=>[String(p.id),p])),seen=new Set();
  if(ids.size!==linked.length)throw new Error('ID pembayaran ganda. Periksa database sebelum mengedit.');
  all.slice(1).forEach((values,i)=>{
   const id=String(values[ix.ID_REALISASI]||''),link=ppdLink_(id);
   if(!link||link.requestId!==r.id)return;
   const payment=ids.get(id);
   if(!payment||seen.has(id)||Number(values[ix.NILAI_PENGELUARAN])!==payment.nilai||!Number.isSafeInteger(payment.nilai)||payment.nilai<=0)throw new Error('Data pembayaran berubah atau tidak valid; perubahan dibatalkan.');
   seen.add(id);
   const changed={};Object.entries(fields).forEach(([k,v])=>{if(String(values[ix[k]]??'')!==String(v??''))changed[k]=v;});
   if(Object.keys(changed).length){changed.DIUBAH_PADA=row.DIUBAH_PADA;blocks.push(...ppdWriteBlocks_(sh,i+2,headers,changed));}
  });
  if(seen.size!==ids.size)throw new Error('Pembayaran terkait tidak lengkap; perubahan dibatalkan.');
 }
 blocks.push(...ppdWriteBlocks_(x.sh,r.row,x.headers,row));
 // SpreadsheetApp has no cross-sheet transaction. Apply under a script lock and restore touched cells if a write fails.
 const attempted=[];
 try{for(const b of blocks){attempted.push(b);b.range.setValues([b.after]);}SpreadsheetApp.flush();}
 catch(e){
  let rollbackFailed=false;
  for(let i=attempted.length-1;i>=0;i--){try{attempted[i].range.setValues([attempted[i].before]);}catch(err){rollbackFailed=true;}}
  try{SpreadsheetApp.flush();}catch(err){rollbackFailed=true;}
  if(rollbackFailed)throw new Error('Sinkronisasi gagal dan pemulihan belum terkonfirmasi. Jangan lanjutkan pembayaran; periksa baris pengajuan dan realisasi sebelum mencoba kembali.');
  throw new Error('Perubahan dibatalkan dan data sebelumnya dipulihkan: '+(e.message||String(e)));
 }
}
function ppdEditAudit_(user,r,row,status){
 const fields=[['Paket','idPaket','ID_PAKET'],['Kode paket','kode','KODE_PAKET'],['Jenis biaya','jenisBiaya','JENIS_BIAYA'],['Perusahaan','perusahaan','PERUSAHAAN'],['Kategori','kategori','KATEGORI'],['Uraian','uraian','URAIAN'],['Penerima','penerima','PENERIMA'],['Nominal','nilai','NILAI_PENGAJUAN'],['Dokumen','documentUrl','URL_DOKUMEN'],['Catatan','catatan','CATATAN']];
 const changes=fields.filter(([,old,key])=>String(r[old]??'')!==String(row[key]??'')).map(([label,old,key])=>label+': '+String(r[old]??'')+' → '+String(row[key]??''));
 const date=Utilities.formatDate(row.TANGGAL_PENGAJUAN,APP_CONFIG.timezone,'yyyy-MM-dd');
 if(r.tanggal!==date)changes.push('Tanggal: '+r.tanggal+' → '+date);
 if(r.approval!==status)changes.push('Status: '+r.approval+' → '+status);
 return ppdAudit_(user,'Pengajuan diperbarui',changes.join(' | ')||'Data disimpan ulang tanpa perubahan.');
}
function deletePaymentRequest(d){
 const user=requireAdmin_();
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const x=ppdLoad_(),r=x.requests.find(q=>q.id===String(d?.id||''));
  if(!r)throw new Error('Pengajuan tidak ditemukan.');
  if(r.approval==='DELETED')return {ok:true,id:r.id,message:'Pengajuan sudah dihapus.'};
  if(r.version!==Number(d?.version))throw new Error('Pengajuan telah berubah. Sinkronkan data.');
  if(!ppdCanDelete_(r))throw new Error('Pengajuan yang memiliki pembayaran tidak dapat dihapus.');
  ppdObject_(x,r,{STATUS_APPROVAL:'DELETED',VERSI:r.version+1,RIWAYAT_JSON:ppdHistory_(r,ppdAudit_(user,'Pengajuan dihapus','Soft delete | '+r.nomor+' | Status sebelumnya: '+r.approval+' | Nominal: '+r.nilai)),DIUBAH_PADA:new Date(),PENGGUNA:user.email});
  SpreadsheetApp.flush();return {ok:true,id:r.id,message:'Pengajuan berhasil dihapus dari daftar. Riwayat tetap tersimpan.'};
 }finally{lock.releaseLock();}
}
function savePaymentRequest(d){
 const user=requireAdmin_();if(!d)throw new Error('Data pengajuan kosong.');
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const x=ppdLoad_(),id=String(d.id||''),existing=!!d.edit,r=x.requests.find(q=>q.id===id);
  if(!/^[a-zA-Z0-9-]{16,80}$/.test(id))throw new Error('ID pengajuan tidak valid.');
  if(!existing&&r){if(r.approval==='DELETED')throw new Error('Nomor ini telah dihapus. Mulai pengajuan baru.');return {ok:true,id:r.id,nomor:r.nomor,message:'Pengajuan sudah tersimpan. Tidak dibuat ulang.'};}
  if(existing&&(!ppdCanEdit_(r)||r.version!==Number(d.version)))throw new Error('Pengajuan telah berubah atau dihapus. Sinkronkan data sebelum mengedit.');
  if(existing&&(Number(d.expectedPaid)!==r.paid||Number(d.expectedPayments)!==r.payments.length))throw new Error('Pembayaran berubah sejak formulir dibuka. Sinkronkan dan buka ulang Edit.');
  const p=x.data.projects.find(p=>String(p.id)===String(d.idPaket));if(!p)throw new Error('Paket pekerjaan tidak ditemukan.');
  const tanggal=ppdDate_(d.tanggal),jenis=String(d.jenisBiaya||'').toUpperCase(),company=ppdText_(d.perusahaan,200,true),kategori=String(d.kategori||''),nilai=ppdMoney_(d.nilai);
  if(tanggal>Utilities.formatDate(new Date(),APP_CONFIG.timezone,'yyyy-MM-dd'))throw new Error('Tanggal pengajuan tidak boleh di masa depan.');
  if(r&&nilai<r.paid)throw new Error('Nominal pengajuan tidak boleh lebih kecil dari total pembayaran: Rp '+r.paid+'.');
  if(r&&r.payments.some(p=>!p.tanggal||tanggal>p.tanggal))throw new Error('Tanggal pengajuan tidak boleh melewati tanggal pembayaran pertama.');
  if(!PPD_CATEGORIES_.includes(kategori))throw new Error('Kategori biaya tidak valid.');
  if(jenis==='APN'){if(!ppdApn_(company))throw new Error('Biaya APN harus menggunakan perusahaan APN.');}
  else if(jenis==='KSO'){if(String(p.statusProyek).toUpperCase()!=='KSO'||ppdApn_(company)||![p.leadfirm,...(p.members||[]).map(m=>m.nama)].some(n=>ppdNorm_(n)===ppdNorm_(company)))throw new Error('Perusahaan KSO tidak terdaftar untuk paket ini.');}
  else throw new Error('Pilih jenis biaya.');
  const documentUrl=ppdUrl_(d.documentUrl,false),now=new Date();
  const seq=Math.max(0,...x.requests.map(q=>Number(q.nomor.split('/').pop())||0))+1;
  const nomor=r?r.nomor:'PPD/'+tanggal.slice(0,4)+'/'+String(seq).padStart(4,'0');
  const row={ID_PENGAJUAN:id,NOMOR_PENGAJUAN:nomor,ID_PAKET:p.id,KODE_PAKET:p.kode,NAMA_PAKET:p.nama,TANGGAL_PENGAJUAN:new Date(tanggal+'T00:00:00+08:00'),JENIS_BIAYA:jenis,PERUSAHAAN:jenis==='APN'?APP_CONFIG.company:company,KATEGORI:kategori,URAIAN:ppdText_(d.uraian,1500,true),PENERIMA:ppdText_(d.penerima,200,true),NILAI_PENGAJUAN:nilai,URL_DOKUMEN:documentUrl,CATATAN:ppdText_(d.catatan,1500,false),STATUS_APPROVAL:'',VERSI:r?r.version+1:1,RIWAYAT_JSON:'',DIBUAT_PADA:now,DIUBAH_PADA:now,PENGGUNA:user.email};
  const status=ppdEditedApproval_(r,row,!!d.submit);row.STATUS_APPROVAL=status;
  const audit=r?ppdEditAudit_(user,r,row,status):ppdAudit_(user,status==='SUBMITTED'?'Diajukan':'Draft dibuat','');
  if(r&&r.payments.length)audit.note+=' | Pembayaran dipertahankan: Rp '+r.paid+' ('+r.payments.length+' transaksi). Sisa baru: Rp '+(nilai-r.paid)+'.'+(status==='SUBMITTED'?' Sisa wajib verifikasi dan persetujuan ulang.':'');
  row.RIWAYAT_JSON=ppdHistory_(r,audit);
  if(r){delete row.DIBUAT_PADA;ppdCommitEdit_(x,r,row);}else{x.sh.appendRow(x.headers.map(h=>ppdCell_(row[h]??'')));SpreadsheetApp.flush();}
  const paid=r?r.paid:0;
  return {ok:true,id,nomor,approval:status,paid,remaining:Math.max(0,nilai-paid),message:r&&r.payments.length?(status==='SUBMITTED'?'Pengajuan diperbarui dan realisasi disinkronkan. Sisa pembayaran menunggu verifikasi.':'Pengajuan dan realisasi diperbarui. Riwayat pembayaran tetap utuh.'):status==='SUBMITTED'?(r?'Pengajuan diperbarui dan dikirim untuk verifikasi.':'Pengajuan dikirim untuk verifikasi.'):'Draft pengajuan disimpan.'};
 }finally{lock.releaseLock();}
}
function transitionPaymentRequest(d){
 const user=requireAdmin_(),lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const x=ppdLoad_(),r=x.requests.find(q=>q.id===String(d.id));if(!r||r.version!==Number(d.version))throw new Error('Pengajuan telah berubah. Sinkronkan data.');
  const allowed={DRAFT:['SUBMITTED'],SUBMITTED:['VERIFIED','REJECTED'],VERIFIED:['APPROVED','REJECTED']};
  const next=String(d.next);if(!(allowed[r.approval]||[]).includes(next)||(r.paid>0&&(r.remaining<=0||!['SUBMITTED','VERIFIED'].includes(r.approval))))throw new Error('Perubahan status tidak diizinkan.');
  if(next==='SUBMITTED'||next==='VERIFIED'||next==='APPROVED')ppdUrl_(r.documentUrl,false);
  let note=ppdText_(d.note,1500,next==='REJECTED');const budget=ppdBudget_(x,r);
  if(next==='APPROVED')note+=(note?' | ':'')+budget.map(a=>a.label+': '+a.warning).join('; ');
  const label=(r.paid>0?'Sisa pembayaran ':'')+{SUBMITTED:'Diajukan',VERIFIED:'Diverifikasi',APPROVED:'Disetujui',REJECTED:'Ditolak'}[next];
  ppdObject_(x,r,{STATUS_APPROVAL:next,VERSI:r.version+1,RIWAYAT_JSON:ppdHistory_(r,ppdAudit_(user,label,note)),DIUBAH_PADA:new Date(),PENGGUNA:user.email});
  SpreadsheetApp.flush();return {ok:true,message:'Pengajuan '+label.toLowerCase()+'.',budget};
 }finally{lock.releaseLock();}
}
function recordPaymentRequest(d){
 const user=requireAdmin_(),lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const x=ppdLoad_(),r=x.requests.find(q=>q.id===String(d.id));if(!r)throw new Error('Pengajuan tidak ditemukan.');
  const ref=ppdText_(d.reference,120,true).toLowerCase().replace(/\s+/g,' '),id=PPD_PREFIX_+r.id+'|'+encodeURIComponent(ref),nilai=ppdMoney_(d.nilai),tanggal=ppdDate_(d.tanggal),url=ppdUrl_(d.buktiUrl,false),note=ppdText_(d.catatan,1500,false);
  const prior=x.data.records.find(p=>p.id===id);
  if(prior){if(prior.nilai===nilai&&prior.tanggal===tanggal&&prior.buktiUrl===url)return {ok:true,id,message:'Pembayaran ini sudah tercatat; tidak dibuat ulang.'};throw new Error('Referensi pembayaran telah digunakan untuk pengajuan ini.');}
  if(r.version!==Number(d.version))throw new Error('Pengajuan telah berubah. Sinkronkan dan buka kembali form pembayaran.');
  if(r.approval!=='APPROVED'||!['APPROVED','PARTIAL'].includes(r.status))throw new Error('Pembayaran hanya untuk pengajuan yang disetujui dan belum lunas.');
  if(r.payments.some(p=>String(p.idPaket)!==r.idPaket||p.jenisBiaya!==r.jenisBiaya||ppdNorm_(p.perusahaan)!==ppdNorm_(r.perusahaan)||p.kategori!==r.kategori||p.uraian!==r.uraian||p.penerima!==r.penerima))throw new Error('Data realisasi terkait belum sinkron. Periksa dan simpan ulang pengajuan sebelum membayar sisa.');

  if(nilai>r.remaining)throw new Error('Nominal pembayaran melebihi sisa tagihan.');
  if(tanggal<r.tanggal||tanggal>Utilities.formatDate(new Date(),APP_CONFIG.timezone,'yyyy-MM-dd'))throw new Error('Tanggal pembayaran harus antara tanggal pengajuan dan hari ini.');
  // No secondary payment sheet or status write: a single row is the source of truth.
  const sh=x.ss.getSheetByName(APP_CONFIG.sheets.realization),headers=sh.getDataRange().getValues()[0].map(String),now=new Date();
  const row={ID_REALISASI:id,ID_PAKET:r.idPaket,KODE_PAKET:r.kode,NAMA_PAKET:r.nama,TANGGAL_TRANSAKSI:new Date(tanggal+'T00:00:00+08:00'),KATEGORI:r.kategori,URAIAN:r.uraian,PENERIMA:r.penerima,NILAI_PENGELUARAN:nilai,URL_BUKTI:url,CATATAN:'Pengajuan '+r.nomor+' | Ref: '+ref+(note?' | '+note:''),DIBUAT_PADA:now,DIUBAH_PADA:now,PENGGUNA:user.email,JENIS_BIAYA:r.jenisBiaya,PERUSAHAAN:r.perusahaan};
  if(Object.keys(row).some(k=>!headers.includes(k)))throw new Error('Header realisasi belum lengkap. Jalankan setupDatabase().');
  sh.appendRow(headers.map(h=>ppdCell_(row[h]??'')));SpreadsheetApp.flush();
  return {ok:true,id,message:nilai===r.remaining?'Pembayaran lunas tercatat pada Realisasi Biaya Proyek.':'Pembayaran sebagian tercatat pada Realisasi Biaya Proyek.'};
 }finally{lock.releaseLock();}
}
function uploadPaymentRequestDocument(d){
 requireAdmin_();const allowed={'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png'},mime=String(d?.mime||'');
 if(!allowed[mime])throw new Error('Dokumen hanya PDF, JPG, atau PNG.');
 const base64=String(d?.base64||'');if(!base64||base64.length>14*1024*1024)throw new Error('Ukuran maksimal dokumen 10 MB.');
 const bytes=Utilities.base64Decode(base64);if(!bytes.length||bytes.length>10*1024*1024)throw new Error('Ukuran maksimal dokumen 10 MB.');
 const b=i=>(bytes[i]+256)%256,valid=mime==='application/pdf'?b(0)===37&&b(1)===80&&b(2)===68&&b(3)===70:mime==='image/jpeg'?b(0)===255&&b(1)===216:b(0)===137&&b(1)===80&&b(2)===78&&b(3)===71;
 if(!valid)throw new Error('Isi dokumen tidak sesuai jenis file.');
 // Legacy small-file endpoint: new uploads must also identify their document type and project.
 if(!['ppdRequest','ppdPayment'].includes(d.kind))throw new Error('Jenis dokumen dan paket wajib ditentukan. Gunakan index terbaru.');
 const folder=attachmentFolder_(d),name=String(d.name||'Dokumen').replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,100),file=folder.createFile(Utilities.newBlob(bytes,mime,Utilities.getUuid()+'_'+name));
 return {ok:true,url:file.getUrl(),name:file.getName()};
}

/** Resolve database in editor and deployed web app. */
function databaseSpreadsheet_(){
 const id=PropertiesService.getScriptProperties().getProperty('DATABASE_SPREADSHEET_ID');
 if(id)return SpreadsheetApp.openById(id);
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss)throw new Error('Database belum dikonfigurasi. Admin: jalankan setupDatabase dari editor Apps Script yang terikat spreadsheet.');
 return ss;
}
function ensureHeaderCapacity_(sh,n){if(sh.getMaxColumns()<n)sh.insertColumnsAfter(sh.getMaxColumns(),n-sh.getMaxColumns());}

function uploadPersonnelDocument(d){
 requireAdmin_();
 const nik=String(d?.nik||'').trim(),field=String(d?.field||'').toUpperCase();
 if(!nik||!['KTP','NPWP','IJAZAH','SKK','CV'].includes(field))throw new Error('Identitas atau jenis dokumen tidak valid.');
 const person=getMonitoringPersonnelData().records.find(r=>r.nik===nik);
 if(!person)throw new Error('Personel tidak ditemukan.');
 if(field==='KTP'&&person.ktpSource)throw new Error('KTP dikelola pada aplikasi sumber.');
 const base64=String(d.base64||'');if(!base64||base64.length>14*1024*1024)throw new Error('Maksimal 10 MB.');
 const bytes=Utilities.base64Decode(base64);if(!bytes.length||bytes.length>10*1024*1024)throw new Error('Maksimal 10 MB.');
 const mime=String(d.mimeType||'');if(!['application/pdf','image/jpeg','image/png'].includes(mime))throw new Error('Gunakan PDF, JPG atau PNG.');
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{const root=documentArchiveFolder_(),name='PERSONEL - '+nik.replace(/[^a-zA-Z0-9_-]/g,'_'),folders=root.getFoldersByName(name),folder=folders.hasNext()?folders.next():root.createFolder(name);
 const file=folder.createFile(Utilities.newBlob(bytes,mime,field+'_'+Utilities.getUuid()+'_'+String(d.fileName||'dokumen').replace(/[^a-zA-Z0-9._-]/g,'_')));
 try{return savePersonnelDocument({nik,field,value:file.getUrl()});}catch(e){file.setTrashed(true);throw e;}
 }finally{lock.releaseLock();}
}

// V3.0: new attachments only, separated by document type and canonical project code.
// Existing URLs, legacy combined folder and files are not migrated or modified.
function attachmentSubfolder_(parent,name){
 const folders=parent.getFoldersByName(name);
 return folders.hasNext()?folders.next():parent.createFolder(name);
}
function ppdAttachmentPath_(m){
 let project,type;
 if(m.kind==='ppdRequest'){
  type='DOKUMEN PENGAJUAN PERMINTAAN DANA';
  project=readProjects_().find(p=>String(p.id)===String(m.idPaket||''));
 }else if(m.kind==='ppdPayment'){
  type='DOKUMEN PEMBAYARAN';
  const data=getPaymentRequests(),r=data.requests.find(q=>q.id===String(m.requestId||''));
  if(!r||r.approval!=='APPROVED'||!['APPROVED','PARTIAL'].includes(r.status)||!(r.remaining>0))throw new Error('Pengajuan tidak ditemukan atau belum siap dibayar.');
  if(m.version!==undefined&&Number(m.version)!==r.version)throw new Error('Pengajuan telah berubah. Sinkronkan dan buka kembali form pembayaran.');
  project=data.projects.find(p=>String(p.id)===r.idPaket);
 }else throw new Error('Kategori upload tidak valid. Gunakan index terbaru.');
 const kode=String(project?.kode||'').trim();
 if(!kode||/[\/\u0000-\u001f]/.test(kode))throw new Error('Kode paket pekerjaan tidak tersedia atau tidak valid.');
 return [type,kode];
}
function attachmentFolder_(m){
 let path;
 if(m.kind==='personnel'){
  const nik=String(m.nik||'').trim(),field=String(m.field||'').toUpperCase();
  if(!nik||!['KTP','NPWP','IJAZAH','SKK','CV'].includes(field))throw new Error('Dokumen personel tidak valid.');
  const person=getMonitoringPersonnelData().records.find(r=>r.nik===nik);
  if(!person||(field==='KTP'&&person.ktpSource))throw new Error('Personel tidak tersedia atau KTP dikelola aplikasi sumber.');
  path=['PERSONEL - '+nik.replace(/[^a-zA-Z0-9_-]/g,'_')];
 }else path=ppdAttachmentPath_(m);
 // Resolve payment status before taking this lock: getPaymentRequests() locks independently.
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{return path.reduce((parent,name)=>attachmentSubfolder_(parent,name),documentArchiveFolder_());}
 finally{lock.releaseLock();}
}
// V3.2: replace only the payment proof of an existing realization, even if the
// request is already paid. The original file is never moved or trashed.
function realProofTarget_(input){
 const id=String(input.realizationId||'');
 if(!id)throw new Error('ID transaksi tidak ditemukan.');
 const ss=databaseSpreadsheet_(),sh=ss.getSheetByName(APP_CONFIG.sheets.realization);
 if(!sh)throw new Error('Sheet realisasi tidak tersedia.');
 const all=sh.getDataRange().getValues(),headers=all[0].map(String),ix=Object.fromEntries(headers.map((h,i)=>[h,i]));
 if(['ID_REALISASI','ID_PAKET','KODE_PAKET','URL_BUKTI','NILAI_PENGELUARAN'].some(h=>ix[h]===undefined))throw new Error('Header realisasi belum lengkap.');
 const matches=all.map((r,i)=>i>0&&String(r[ix.ID_REALISASI])===id?i:-1).filter(i=>i>0);
 if(matches.length!==1)throw new Error('Transaksi tidak ditemukan atau ID ganda. Sinkronkan data.');
 const i=matches[0],row=all[i],storedId=String(row[ix.ID_PAKET]||''),storedCode=String(row[ix.KODE_PAKET]||'');
 const projects=readProjects_(),project=projects.find(p=>storedId?String(p.id)===storedId:String(p.kode)===storedCode);
 const code=String(project?.kode||'').trim(),projectId=String(project?.id||'');
 if(!projectId||!code||/[\/\u0000-\u001f]/.test(code))throw new Error('Kode paket pekerjaan tidak tersedia atau tidak valid.');
 if(String(input.projectId||'')!==projectId||String(input.projectCode||'')!==code)throw new Error('Paket transaksi berubah. Sinkronkan dan buka Edit Bukti kembali.');
 const value=String(row[ix.URL_BUKTI]||'');
 return {ss,sh,index:i+1,column:ix.URL_BUKTI+1,id,projectId,projectCode:code,value,amount:Number(row[ix.NILAI_PENGELUARAN])};
}
function realProofCheck_(target,input){
 if(typeof input.expectedUrl!=='string'||target.value!==input.expectedUrl||!Number.isFinite(target.amount)||target.amount<=0||target.amount!==Number(input.expectedAmount))throw new Error('Bukti atau data transaksi telah berubah. Sinkronkan dan buka Edit Bukti kembali.');
}
function beginRealProofFolder_(m){
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const t=realProofTarget_(m);realProofCheck_(t,m);
  const folder=attachmentSubfolder_(attachmentSubfolder_(documentArchiveFolder_(),'DOKUMEN PEMBAYARAN'),t.projectCode);
  return {folder,edit:{realizationId:t.id,projectId:t.projectId,projectCode:t.projectCode,expectedUrl:t.value,expectedAmount:t.amount}};
 }finally{lock.releaseLock();}
}
function commitRealProof_(info,newUrl,user){
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  const t=realProofTarget_(info.edit);realProofCheck_(t,info.edit);
  const url=ppdUrl_(newUrl,true),logs=t.ss.getSheetByName(APP_CONFIG.sheets.logs);
  if(!logs||logs.getLastRow()<1)throw new Error('Log aktivitas belum tersedia. Jalankan setupDatabase() sebelum memperbarui bukti.');
  const lh=logs.getRange(1,1,1,logs.getLastColumn()).getValues()[0].map(String);
  const event={WAKTU:new Date(),AKSI:t.value?'GANTI BUKTI PEMBAYARAN':'TAMBAH BUKTI PEMBAYARAN',ID_PAKET:t.projectId,KETERANGAN:JSON.stringify({idRealisasi:t.id,kodePaket:t.projectCode,urlSebelumnya:t.value,urlBaru:url}),PENGGUNA:user.email};
  if(Object.keys(event).some(k=>!lh.includes(k)))throw new Error('Header log aktivitas belum lengkap. Jalankan setupDatabase().');
  const cell=t.sh.getRange(t.index,t.column),old=cell.getFormula()||ppdCell_(t.value);
  try{
   cell.setValue(url);SpreadsheetApp.flush();
   logs.appendRow(lh.map(h=>event[h]===undefined?'':ppdCell_(event[h])));SpreadsheetApp.flush();
  }catch(e){
   try{cell.setValue(old);SpreadsheetApp.flush();}
   catch(err){throw new Error('Penyimpanan belum terkonfirmasi dan link sebelumnya belum dapat dipulihkan. Sinkronkan data dan periksa transaksi sebelum mencoba lagi.');}
   throw new Error('Penyimpanan bukti dibatalkan; link sebelumnya dipulihkan. '+(e.message||String(e)));
  }
  return {ok:true,updated:true,realizationId:t.id,url,message:'Bukti pembayaran berhasil diperbarui. Dokumen sebelumnya tetap tersimpan.'};
 }finally{lock.releaseLock();}
}
function beginAttachmentUpload(m){
 const user=requireAdmin_(),total=Number(m.totalBytes),mime=String(m.mime||'');
 if(!Number.isSafeInteger(total)||total<=0||total>DOC_ARCHIVE_CONFIG_.maxBytes)throw new Error('Ukuran maksimal 1 GB per file.');
 if(!['application/pdf','image/jpeg','image/png'].includes(mime))throw new Error('Gunakan PDF, JPG atau PNG.');
 const proofEdit=m.kind==='realProofEdit'?beginRealProofFolder_(m):null,folder=proofEdit?proofEdit.folder:attachmentFolder_(m),token=Utilities.getUuid(),name=(m.kind==='personnel'?m.field+'_':'')+token+'_'+String(m.name||'dokumen').replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,120);
 const response=UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,webViewLink',{method:'post',contentType:'application/json',payload:JSON.stringify({name,mimeType:mime,parents:[folder.getId()]}),headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken(),'X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(total)},muteHttpExceptions:true});
 const hs=response.getAllHeaders(),key=Object.keys(hs).find(k=>k.toLowerCase()==='location');if(response.getResponseCode()>=300||!key)throw new Error('Gagal memulai upload Drive.');
 PropertiesService.getUserProperties().setProperty('UPLOAD_'+token,JSON.stringify({kind:m.kind,nik:m.nik||'',field:m.field||'',folder:folder.getId(),name,total,mime,user:user.email,edit:proofEdit?proofEdit.edit:null}));
 return {sessionUrl:String(hs[key]),token};
}
function finalizeAttachmentUpload(m){
 const user=requireAdmin_(),props=PropertiesService.getUserProperties(),key='UPLOAD_'+String(m.token||''),raw=props.getProperty(key);if(!raw)throw new Error('Sesi dokumen tidak ditemukan.');
 const info=JSON.parse(raw),file=DriveApp.getFileById(String(m.fileId||''));if(info.user!==user.email||file.getName()!==info.name||file.getSize()!==info.total||file.getMimeType()!==info.mime)throw new Error('File tidak sesuai sesi.');
 const parents=file.getParents();let found=false;while(parents.hasNext())if(parents.next().getId()===info.folder)found=true;if(!found)throw new Error('Folder file tidak sesuai.');
 if(info.kind==='personnel'){attachmentFolder_(info);savePersonnelDocument({nik:info.nik,field:info.field,value:file.getUrl()});}
 if(info.kind==='realProofEdit'){
  const result=commitRealProof_(info,file.getUrl(),user);
  props.deleteProperty(key);return {...result,name:file.getName()};
 }
 props.deleteProperty(key);return {ok:true,url:file.getUrl(),name:file.getName()};
}
