// ============================================================
//  stok-app.js  –  Logika Vue untuk stok.html
//  SITTA UT – Tugas Praktik 3
// ============================================================

// ── Data dummy (inline, sesuai dataBahanAjar.json) ─────────
const dataBahanAjar = {
  upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
  kategoriList: ["MK Wajib", "MK Pilihan", "Praktikum", "Problem-Based"],
  pengirimanList: [
    { kode: "REG", nama: "Reguler (3-5 hari)" },
    { kode: "EXP", nama: "Ekspres (1-2 hari)" },
  ],
  paket: [
    { kode: "PAKET-UT-001", nama: "PAKET IPS Dasar",  isi: ["EKMA4116","EKMA4115"],  harga: 120000 },
    { kode: "PAKET-UT-002", nama: "PAKET IPA Dasar",  isi: ["BIOL4201","FISIP4001"], harga: 140000 },
  ],
  stok: [
    {
      kode: "EKMA4116", judul: "Pengantar Manajemen",
      kategori: "MK Wajib", upbjj: "Jakarta", lokasiRak: "R1-A3",
      harga: 65000, qty: 28, safety: 20,
      catatanHTML: "<em>Edisi 2024, cetak ulang</em>",
    },
    {
      kode: "EKMA4115", judul: "Pengantar Akuntansi",
      kategori: "MK Wajib", upbjj: "Jakarta", lokasiRak: "R1-A4",
      harga: 60000, qty: 7, safety: 15,
      catatanHTML: "<strong>Cover baru</strong>",
    },
    {
      kode: "BIOL4201", judul: "Biologi Umum (Praktikum)",
      kategori: "Praktikum", upbjj: "Surabaya", lokasiRak: "R3-B2",
      harga: 80000, qty: 12, safety: 10,
      catatanHTML: "Butuh <u>pendingin</u> untuk kit basah",
    },
    {
      kode: "FISIP4001", judul: "Dasar-Dasar Sosiologi",
      kategori: "MK Pilihan", upbjj: "Makassar", lokasiRak: "R2-C1",
      harga: 55000, qty: 2, safety: 8,
      catatanHTML: "Stok <i>menipis</i>, prioritaskan reorder",
    },
  ],
};

// ── Filter helpers (Vue 3: dipakai sebagai methods/computed) ─
const filters = {
  /**
   * formatRupiah – ubah angka ke format Rp xx.xxx
   */
  formatRupiah(nilai) {
    if (nilai == null) return "-";
    return "Rp " + Number(nilai).toLocaleString("id-ID");
  },

  /**
   * statusStok – label berbasis qty vs safety stock
   */
  statusStok(qty, safety) {
    if (qty === 0)          return { label: "Habis",   cls: "badge-danger" };
    if (qty <= safety * 0.5) return { label: "Kritis",  cls: "badge-danger" };
    if (qty <= safety)      return { label: "Menipis", cls: "badge-warn"   };
    return                         { label: "Aman",    cls: "badge-ok"     };
  },

  /**
   * badgeKategori – warna badge sesuai kategori
   */
  badgeKategori(kat) {
    const map = {
      "MK Wajib":     "badge-mk",
      "MK Pilihan":   "badge-pil",
      "Praktikum":    "badge-prak",
      "Problem-Based":"badge-info",
    };
    return map[kat] || "badge-info";
  },

  /**
   * persenStok – persentase qty/safety (maks 100)
   */
  persenStok(qty, safety) {
    const pct = Math.min((qty / (safety * 2)) * 100, 100);
    return Math.round(pct);
  },

  /**
   * warnaBatang – warna progress bar
   */
  warnaBatang(qty, safety) {
    if (qty <= safety * 0.5) return "#e74c3c";
    if (qty <= safety)       return "#e67e22";
    return "#27ae60";
  },
};

// ── Vue App ─────────────────────────────────────────────────
const { createApp, ref, reactive, computed, watch, onMounted } = Vue;

createApp({
  // ── Data (reactive state) ──────────────────────────────
  setup() {
    /* ---- state dasar ---- */
    const upbjjList    = ref(dataBahanAjar.upbjjList);
    const kategoriList = ref(dataBahanAjar.kategoriList);
    const stokList     = reactive(
      dataBahanAjar.stok.map(s => ({ ...s }))   // salin agar tidak mutasi sumber
    );

    /* ---- filter / pencarian ---- */
    const filterUpbjj    = ref("");
    const filterKategori = ref("");
    const cariJudul      = ref("");

    /* ---- form tambah / edit stok ---- */
    const showForm = ref(false);
    const editMode = ref(false);
    const editIndex = ref(-1);
    const formData = reactive({
      kode: "", judul: "", kategori: "", upbjj: "",
      lokasiRak: "", harga: "", qty: "", safety: "", catatanHTML: "",
    });
    const formError = reactive({});

    /* ---- watcher log ---- */
    const watcherLog = ref([]);

    /* ---- notifikasi ---- */
    const notif = reactive({ show: false, tipe: "alert-ok", pesan: "" });
    let notifTimer = null;

    // ── Computed ────────────────────────────────────────

    /** Stok yang sudah difilter berdasarkan UPBJJ, kategori, dan judul */
    const stokFiltered = computed(() => {
      return stokList.filter(item => {
        const cocokUpbjj    = !filterUpbjj.value    || item.upbjj    === filterUpbjj.value;
        const cocokKategori = !filterKategori.value || item.kategori === filterKategori.value;
        const cocokJudul    = !cariJudul.value      ||
          item.judul.toLowerCase().includes(cariJudul.value.toLowerCase()) ||
          item.kode.toLowerCase().includes(cariJudul.value.toLowerCase());
        return cocokUpbjj && cocokKategori && cocokJudul;
      });
    });

    /** Total nilai stok yang terfilter (qty × harga) */
    const totalNilaiStok = computed(() =>
      stokFiltered.value.reduce((acc, s) => acc + s.qty * s.harga, 0)
    );

    /** Jumlah item yang stoknya di bawah safety */
    const jumlahKritis = computed(() =>
      stokList.filter(s => s.qty <= s.safety).length
    );

    /** Jumlah item yang stok habis */
    const jumlahHabis = computed(() =>
      stokList.filter(s => s.qty === 0).length
    );

    /** Label & kelas badge status stok */
    const statusStok = (qty, safety) => filters.statusStok(qty, safety);

    // ── Methods ────────────────────────────────────────

    /** Format angka ke Rupiah */
    const rupiah = (n) => filters.formatRupiah(n);

    /** Persen untuk progress bar */
    const persenStok = (qty, safety) => filters.persenStok(qty, safety);

    /** Warna progress bar */
    const warnaBatang = (qty, safety) => filters.warnaBatang(qty, safety);

    /** Badge kategori */
    const badgeKategori = (kat) => filters.badgeKategori(kat);

    /** Tampilkan notifikasi */
    function tampilkanNotif(pesan, tipe = "alert-ok") {
      notif.pesan = pesan;
      notif.tipe  = tipe;
      notif.show  = true;
      clearTimeout(notifTimer);
      notifTimer = setTimeout(() => { notif.show = false; }, 3500);
    }

    /** Tulis ke watcher log */
    function catat(pesan, tipe = "log-info") {
      const ts = new Date().toLocaleTimeString("id-ID");
      watcherLog.value.unshift({ ts, pesan, tipe });
      if (watcherLog.value.length > 30) watcherLog.value.pop();
    }

    /** Validasi form */
    function validasiForm() {
      const err = {};
      if (!formData.kode.trim())   err.kode   = "Kode wajib diisi";
      if (!formData.judul.trim())  err.judul  = "Judul wajib diisi";
      if (!formData.upbjj)         err.upbjj  = "UPBJJ wajib dipilih";
      if (!formData.kategori)      err.kategori = "Kategori wajib dipilih";
      if (formData.harga === "" || isNaN(formData.harga) || Number(formData.harga) < 0)
                                   err.harga  = "Harga tidak valid";
      if (formData.qty === ""    || isNaN(formData.qty)   || Number(formData.qty)   < 0)
                                   err.qty    = "Qty tidak valid";
      if (formData.safety === "" || isNaN(formData.safety)|| Number(formData.safety)< 0)
                                   err.safety = "Safety stock tidak valid";
      Object.assign(formError, err);
      return Object.keys(err).length === 0;
    }

    /** Bersihkan form error */
    function clearError(field) { delete formError[field]; }

    /** Buka form tambah baru */
    function bukaFormTambah() {
      Object.assign(formData, {
        kode: "", judul: "", kategori: "", upbjj: "",
        lokasiRak: "", harga: "", qty: "", safety: "", catatanHTML: "",
      });
      Object.keys(formError).forEach(k => delete formError[k]);
      editMode.value  = false;
      editIndex.value = -1;
      showForm.value  = true;
    }

    /** Buka form edit */
    function bukaFormEdit(idx) {
      const item = stokFiltered.value[idx];
      const realIdx = stokList.indexOf(item);
      Object.assign(formData, { ...item });
      Object.keys(formError).forEach(k => delete formError[k]);
      editMode.value  = true;
      editIndex.value = realIdx;
      showForm.value  = true;
    }

    /** Submit form (tambah atau edit) */
    function submitForm() {
      if (!validasiForm()) return;

      const payload = {
        ...formData,
        harga:  Number(formData.harga),
        qty:    Number(formData.qty),
        safety: Number(formData.safety),
      };

      if (editMode.value) {
        Object.assign(stokList[editIndex.value], payload);
        tampilkanNotif(`✏️ Data ${payload.kode} berhasil diperbarui.`, "alert-ok");
        catat(`Edit: ${payload.kode} – qty = ${payload.qty}`, "log-info");
      } else {
        // Cek duplikat kode
        if (stokList.some(s => s.kode === payload.kode)) {
          formError.kode = "Kode sudah ada dalam daftar";
          return;
        }
        stokList.push(payload);
        tampilkanNotif(`✅ Modul ${payload.kode} berhasil ditambahkan.`, "alert-ok");
        catat(`Tambah: ${payload.kode} – ${payload.judul}`, "log-info");
      }
      showForm.value = false;
    }

    /** Hapus item stok */
    function hapusItem(idx) {
      const item = stokFiltered.value[idx];
      const realIdx = stokList.indexOf(item);
      if (!confirm(`Hapus "${item.judul}" dari daftar stok?`)) return;
      stokList.splice(realIdx, 1);
      tampilkanNotif(`🗑️ ${item.kode} dihapus dari daftar.`, "alert-warn");
      catat(`Hapus: ${item.kode}`, "log-warn");
    }

    /** Tutup form dengan keyboard Escape */
    function handleKeydown(e) {
      if (e.key === "Escape" && showForm.value) {
        showForm.value = false;
        catat("Form ditutup via ESC", "log-info");
      }
    }

    onMounted(() => {
      document.addEventListener("keydown", handleKeydown);
      catat("Aplikasi Stok dimuat — data dummy tersedia", "log-info");
    });

    // ── Watchers ────────────────────────────────────────

    /**
     * Watcher 1 – pantau kata kunci pencarian
     * Catat setiap perubahan ke log watcher
     */
    watch(cariJudul, (baru, lama) => {
      if (baru !== lama) {
        catat(
          baru
            ? `🔍 Pencarian berubah: "${lama}" → "${baru}" (${stokFiltered.value.length} hasil)`
            : "🔍 Kata kunci dihapus — semua item ditampilkan",
          "log-info"
        );
      }
    });

    /**
     * Watcher 2 – pantau jumlah item kritis
     * Beri peringatan jika ada stok di bawah safety
     */
    watch(jumlahKritis, (baru, lama) => {
      if (baru > lama) {
        catat(
          `⚠️ Stok kritis bertambah: ${lama} → ${baru} item di bawah safety stock!`,
          "log-warn"
        );
        tampilkanNotif(
          `⚠️ Ada ${baru} modul dengan stok di bawah safety stock!`,
          "alert-warn"
        );
      } else if (baru < lama) {
        catat(`✅ Stok kritis berkurang: ${lama} → ${baru} item`, "log-info");
      }
    });

    /**
     * Watcher 3 – pantau filter UPBJJ yang aktif
     */
    watch(filterUpbjj, (baru) => {
      catat(
        baru
          ? `🏢 Filter UPBJJ aktif: "${baru}"`
          : "🏢 Filter UPBJJ dinonaktifkan",
        "log-info"
      );
    });

    // ── Return ke template ──────────────────────────────
    return {
      upbjjList, kategoriList, stokList,
      filterUpbjj, filterKategori, cariJudul,
      showForm, editMode, formData, formError,
      watcherLog, notif,
      stokFiltered, totalNilaiStok, jumlahKritis, jumlahHabis,
      rupiah, persenStok, warnaBatang, badgeKategori, statusStok, clearError,
      bukaFormTambah, bukaFormEdit, submitForm, hapusItem,
    };
  },
}).mount("#app");
