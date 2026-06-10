// ============================================================
//  tracking-app.js  –  Logika Vue untuk tracking.html
//  SITTA UT – Tugas Praktik 3
// ============================================================

const dataBahanAjar = {
  upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
  pengirimanList: [
    { kode: "REG", nama: "Reguler (3-5 hari)" },
    { kode: "EXP", nama: "Ekspres (1-2 hari)" },
  ],
  paket: [
    {
      kode: "PAKET-UT-001", nama: "PAKET IPS Dasar",
      isi: ["EKMA4116","EKMA4115"], harga: 120000,
    },
    {
      kode: "PAKET-UT-002", nama: "PAKET IPA Dasar",
      isi: ["BIOL4201","FISIP4001"], harga: 140000,
    },
  ],
  tracking: [
    {
      noDO: "DO2025-0001",
      nim: "123456789",
      nama: "Rina Wulandari",
      status: "Dalam Perjalanan",
      ekspedisi: "JNE",
      jenisPengiriman: "REG",
      upbjjTujuan: "Jakarta",
      tanggalKirim: "2025-08-25",
      paket: "PAKET-UT-001",
      total: 120000,
      perjalanan: [
        { waktu: "2025-08-25 10:12:20", keterangan: "Penerimaan di Loket: TANGSEL" },
        { waktu: "2025-08-26 07:45:00", keterangan: "Berangkat dari Hub Tangerang" },
        { waktu: "2025-08-26 15:30:00", keterangan: "Tiba di Hub Jakarta Pusat" },
      ],
    },
    {
      noDO: "DO2025-0002",
      nim: "987654321",
      nama: "Budi Santoso",
      status: "Terkirim",
      ekspedisi: "SiCepat",
      jenisPengiriman: "EXP",
      upbjjTujuan: "Surabaya",
      tanggalKirim: "2025-08-22",
      paket: "PAKET-UT-002",
      total: 140000,
      perjalanan: [
        { waktu: "2025-08-22 09:00:00", keterangan: "Penerimaan di Loket: JAKARTA SELATAN" },
        { waktu: "2025-08-22 14:00:00", keterangan: "Berangkat ke Surabaya" },
        { waktu: "2025-08-23 08:30:00", keterangan: "Tiba di Hub Surabaya" },
        { waktu: "2025-08-23 11:00:00", keterangan: "Terkirim kepada penerima" },
      ],
    },
    {
      noDO: "DO2025-0003",
      nim: "112233445",
      nama: "Dewi Rahayu",
      status: "Diproses",
      ekspedisi: "TIKI",
      jenisPengiriman: "REG",
      upbjjTujuan: "Makassar",
      tanggalKirim: "2025-08-27",
      paket: "PAKET-UT-001",
      total: 120000,
      perjalanan: [
        { waktu: "2025-08-27 13:00:00", keterangan: "DO dibuat, menunggu pickup" },
      ],
    },
  ],
};

// ── Filter Helpers ────────────────────────────────────────
const filters = {
  formatRupiah(nilai) {
    if (nilai == null) return "-";
    return "Rp " + Number(nilai).toLocaleString("id-ID");
  },
  formatTanggal(tgl) {
    if (!tgl) return "-";
    const d = new Date(tgl);
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  },
  statusInfo(status) {
    const map = {
      "Diproses":          { cls: "badge-info",   ikon: "🕐" },
      "Dalam Perjalanan":  { cls: "badge-warn",   ikon: "🚚" },
      "Terkirim":          { cls: "badge-ok",     ikon: "✅" },
      "Dikembalikan":      { cls: "badge-danger", ikon: "↩️" },
    };
    return map[status] || { cls: "badge-info", ikon: "📦" };
  },
};

// ── Vue App ───────────────────────────────────────────────
const { createApp, ref, reactive, computed, watch, onMounted } = Vue;

createApp({
  setup() {
    // ── State Data ───────────────────────────────────
    const doList      = reactive(dataBahanAjar.tracking.map(t => ({ ...t,
      perjalanan: t.perjalanan.map(p => ({...p}))
    })));
    const paketList   = ref(dataBahanAjar.paket);
    const upbjjList   = ref(dataBahanAjar.upbjjList);
    const pengList    = ref(dataBahanAjar.pengirimanList);

    // ── State UI ──────────────────────────────────────
    const cariNIM     = ref("");
    const cariNamaDO  = ref("");
    const filterStatus = ref("");
    const filterUpbjj  = ref("");
    const detailIndex  = ref(-1);   // index DO yang sedang dilihat
    const watcherLog   = ref([]);
    const notif        = reactive({ show: false, tipe: "alert-ok", pesan: "" });
    let notifTimer = null;

    // ── State Form Buat DO Baru ───────────────────────
    const showFormDO = ref(false);
    const formDO = reactive({
      noDO: "", nim: "", nama: "",
      ekspedisi: "", jenisPengiriman: "", upbjjTujuan: "",
      paketKode: "", tanggalKirim: "",
    });
    const formDOError = reactive({});

    // ── State Form Tambah Perjalanan ──────────────────
    const showFormPerj = ref(false);
    const indexPerj = ref(-1);
    const keteranganBaru = ref("");

    // ── Computed ──────────────────────────────────────

    /** DO yang sudah difilter */
    const doFiltered = computed(() => {
      return doList.filter(d => {
        const cocokNIM    = !cariNIM.value   || d.nim.includes(cariNIM.value.trim());
        const cocokNamaDO = !cariNamaDO.value ||
          d.nama.toLowerCase().includes(cariNamaDO.value.toLowerCase()) ||
          d.noDO.toLowerCase().includes(cariNamaDO.value.toLowerCase());
        const cocokStatus = !filterStatus.value || d.status === filterStatus.value;
        const cocokUpbjj  = !filterUpbjj.value  || d.upbjjTujuan === filterUpbjj.value;
        return cocokNIM && cocokNamaDO && cocokStatus && cocokUpbjj;
      });
    });

    /** Detail DO yang sedang dipilih */
    const doDetail = computed(() => {
      if (detailIndex.value < 0 || detailIndex.value >= doFiltered.value.length)
        return null;
      return doFiltered.value[detailIndex.value];
    });

    /** Nama paket dari kode paket */
    const namaPaket = (kode) => {
      const p = paketList.value.find(p => p.kode === kode);
      return p ? p.nama : kode;
    };

    /** Nama jenis pengiriman dari kode */
    const namaPengiriman = (kode) => {
      const p = pengList.value.find(p => p.kode === kode);
      return p ? p.nama : kode;
    };

    /** Statistik ringkasan */
    const statDiproses = computed(() => doList.filter(d => d.status === "Diproses").length);
    const statJalan    = computed(() => doList.filter(d => d.status === "Dalam Perjalanan").length);
    const statKirim    = computed(() => doList.filter(d => d.status === "Terkirim").length);

    /** Total nilai seluruh DO */
    const totalNilaiDO = computed(() => doList.reduce((a, d) => a + (d.total || 0), 0));

    // ── Methods / Helpers ─────────────────────────────

    const rupiah  = (n) => filters.formatRupiah(n);
    const tglFmt  = (t) => filters.formatTanggal(t);
    const statInf = (s) => filters.statusInfo(s);

    const daftarStatus = ["Diproses", "Dalam Perjalanan", "Terkirim", "Dikembalikan"];

    function tampilkanNotif(pesan, tipe = "alert-ok") {
      notif.pesan = pesan;
      notif.tipe  = tipe;
      notif.show  = true;
      clearTimeout(notifTimer);
      notifTimer = setTimeout(() => { notif.show = false; }, 3500);
    }

    function catat(pesan, tipe = "log-info") {
      const ts = new Date().toLocaleTimeString("id-ID");
      watcherLog.value.unshift({ ts, pesan, tipe });
      if (watcherLog.value.length > 30) watcherLog.value.pop();
    }

    /** Pilih detail DO */
    function lihatDetail(idx) {
      detailIndex.value = (detailIndex.value === idx) ? -1 : idx;
    }

    /** Update status DO */
    function updateStatus(doObj, statusBaru) {
      const realIdx = doList.indexOf(doObj);
      if (realIdx < 0) return;
      const lama = doList[realIdx].status;
      doList[realIdx].status = statusBaru;
      doList[realIdx].perjalanan.push({
        waktu: new Date().toISOString().replace("T", " ").slice(0, 19),
        keterangan: `Status diperbarui: ${lama} → ${statusBaru}`,
      });
      tampilkanNotif(`✅ Status ${doObj.noDO} diperbarui: ${statusBaru}`, "alert-ok");
      catat(`Status ${doObj.noDO}: ${lama} → ${statusBaru}`, "log-info");
    }

    /** Buka form tambah perjalanan */
    function bukaFormPerj(doObj) {
      indexPerj.value = doList.indexOf(doObj);
      keteranganBaru.value = "";
      showFormPerj.value = true;
    }

    /** Simpan update perjalanan */
    function simpanPerjalanan() {
      if (!keteranganBaru.value.trim()) return;
      doList[indexPerj.value].perjalanan.push({
        waktu: new Date().toISOString().replace("T", " ").slice(0, 19),
        keterangan: keteranganBaru.value.trim(),
      });
      tampilkanNotif("📍 Checkpoint perjalanan ditambahkan.", "alert-ok");
      catat(`Perjalanan ${doList[indexPerj.value].noDO}: "${keteranganBaru.value.trim()}"`, "log-info");
      showFormPerj.value = false;
    }

    /** Validasi form DO baru */
    function validasiFormDO() {
      const err = {};
      if (!formDO.noDO.trim())        err.noDO        = "Nomor DO wajib diisi";
      if (!formDO.nim.trim())         err.nim         = "NIM wajib diisi";
      if (!formDO.nama.trim())        err.nama        = "Nama wajib diisi";
      if (!formDO.ekspedisi.trim())   err.ekspedisi   = "Ekspedisi wajib diisi";
      if (!formDO.jenisPengiriman)    err.jenisPengiriman = "Jenis pengiriman wajib dipilih";
      if (!formDO.upbjjTujuan)        err.upbjjTujuan = "UPBJJ tujuan wajib dipilih";
      if (!formDO.paketKode)          err.paketKode   = "Paket wajib dipilih";
      if (!formDO.tanggalKirim)       err.tanggalKirim= "Tanggal kirim wajib diisi";
      Object.assign(formDOError, err);
      return Object.keys(err).length === 0;
    }

    function clearErrDO(field) { delete formDOError[field]; }

    function bukaFormDO() {
      // generate nomor DO otomatis
      const last = doList.length > 0
        ? parseInt(doList[doList.length - 1].noDO.split("-")[1]) + 1
        : 1;
      Object.assign(formDO, {
        noDO: `DO2025-${String(last).padStart(4, "0")}`,
        nim: "", nama: "", ekspedisi: "",
        jenisPengiriman: "", upbjjTujuan: "",
        paketKode: "", tanggalKirim: new Date().toISOString().slice(0,10),
      });
      Object.keys(formDOError).forEach(k => delete formDOError[k]);
      showFormDO.value = true;
    }

    function submitFormDO() {
      if (!validasiFormDO()) return;
      const paketObj = paketList.value.find(p => p.kode === formDO.paketKode);
      doList.push({
        noDO: formDO.noDO,
        nim: formDO.nim,
        nama: formDO.nama,
        status: "Diproses",
        ekspedisi: formDO.ekspedisi,
        jenisPengiriman: formDO.jenisPengiriman,
        upbjjTujuan: formDO.upbjjTujuan,
        tanggalKirim: formDO.tanggalKirim,
        paket: formDO.paketKode,
        total: paketObj ? paketObj.harga : 0,
        perjalanan: [
          {
            waktu: new Date().toISOString().replace("T"," ").slice(0,19),
            keterangan: `DO ${formDO.noDO} dibuat — menunggu pickup`,
          }
        ],
      });
      tampilkanNotif(`📦 DO ${formDO.noDO} berhasil dibuat!`, "alert-ok");
      catat(`Buat DO baru: ${formDO.noDO} – ${formDO.nama}`, "log-info");
      showFormDO.value = false;
    }

    /** Keyboard handler */
    function handleKeydown(e) {
      if (e.key === "Escape") {
        if (showFormDO.value)   { showFormDO.value   = false; catat("Form DO ditutup (ESC)","log-info"); }
        if (showFormPerj.value) { showFormPerj.value = false; }
      }
      // Tekan 'n' untuk buat DO baru (keyboard shortcut)
      if (e.key === "n" && !showFormDO.value && !showFormPerj.value
          && !["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)) {
        bukaFormDO();
        catat("Form DO dibuka via shortcut 'N'", "log-info");
      }
    }

    onMounted(() => {
      document.addEventListener("keydown", handleKeydown);
      catat("Aplikasi Tracking DO dimuat — tekan 'N' untuk buat DO baru", "log-info");
    });

    // ── Watchers ─────────────────────────────────────

    /**
     * Watcher 1 – pantau NIM yang dimasukkan
     * Catat saat pengguna mengetik NIM
     */
    watch(cariNIM, (baru) => {
      if (baru.length >= 3) {
        catat(
          `🔍 Cari NIM: "${baru}" → ${doFiltered.value.length} hasil`,
          "log-info"
        );
      } else if (baru.length === 0) {
        catat("🔍 Pencarian NIM dikosongkan", "log-info");
      }
    });

    /**
     * Watcher 2 – pantau jumlah DO "Dalam Perjalanan"
     * Beri info setiap kali ada perubahan
     */
    watch(statJalan, (baru, lama) => {
      if (baru !== lama) {
        catat(
          `🚚 DO "Dalam Perjalanan" berubah: ${lama} → ${baru}`,
          baru > lama ? "log-warn" : "log-info"
        );
      }
    });

    /**
     * Watcher 3 – pantau total DO terkirim
     */
    watch(statKirim, (baru, lama) => {
      if (baru > lama) {
        catat(`✅ DO terkirim bertambah: ${lama} → ${baru}`, "log-info");
        tampilkanNotif(`✅ ${baru} DO sudah berhasil terkirim!`, "alert-ok");
      }
    });

    /**
     * Watcher 4 – pantau filter status aktif
     */
    watch(filterStatus, (baru) => {
      catat(
        baru ? `📋 Filter status: "${baru}"` : "📋 Filter status dinonaktifkan",
        "log-info"
      );
    });

    // ── Return ────────────────────────────────────────
    return {
      doList, paketList, upbjjList, pengList,
      cariNIM, cariNamaDO, filterStatus, filterUpbjj,
      detailIndex, watcherLog, notif,
      showFormDO, formDO, formDOError,
      showFormPerj, keteranganBaru,
      doFiltered, doDetail,
      statDiproses, statJalan, statKirim, totalNilaiDO,
      daftarStatus,
      rupiah, tglFmt, statInf, namaPaket, namaPengiriman,
      lihatDetail, updateStatus, bukaFormPerj, simpanPerjalanan,
      bukaFormDO, submitFormDO, clearErrDO,
    };
  },
}).mount("#app");
