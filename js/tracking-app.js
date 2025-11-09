// js/tracking-app.js (with localStorage persistence)
const STORAGE_KEY_TRACKING = 'sitta_tracking_v1';

new Vue({
  el: '#app',
  data: {
    pengirimanList: window.dataBahan.pengirimanList.slice(),
    paket: window.dataBahan.paket.slice(),
    stokMaster: window.dataBahan.stok.slice(),
    tracking: {}, // terisi di created()
    newOrder: {
      nomorDO: '',
      nim: '',
      nama: '',
      ekspedisi: '',
      paketKode: '',
      tanggalKirim: (new Date()).toISOString().slice(0,10),
      total: 0,
      status: 'Dalam Proses'
    },
    paketDetail: null,
    formErrors: [],
    activeDetail: null
  },
  computed: {
    trackingSorted() {
      const keys = Object.keys(this.tracking).sort().reverse();
      const obj = {}; keys.forEach(k => obj[k] = this.tracking[k]); return obj;
    }
  },
  watch: {
    'newOrder.paketKode'(newVal) {
      const p = this.paket.find(x=>x.kode === newVal);
      this.paketDetail = p || null;
      this.newOrder.total = p ? p.harga : 0;
      console.log('Watcher: paket dipilih ->', newVal);
    },
    tracking: {
      handler(newVal){
        try{
          localStorage.setItem(STORAGE_KEY_TRACKING, JSON.stringify(newVal));
        } catch(e){ console.warn('Gagal menyimpan tracking ke localStorage', e); }
      },
      deep: true
    }
  },
  created(){
    try{
      const saved = localStorage.getItem(STORAGE_KEY_TRACKING);
      if (saved) {
        this.tracking = JSON.parse(saved);
      } else {
        this.tracking = JSON.parse(JSON.stringify(window.dataBahan.tracking || {}));
      }
    } catch(e){
      console.warn('Error membaca localStorage tracking, gunakan data default', e);
      this.tracking = JSON.parse(JSON.stringify(window.dataBahan.tracking || {}));
    }
    this.newOrder.nomorDO = this.generateDONumber();
  },
  methods: {
    generateDONumber(){
      const year = (new Date()).getFullYear();
      const existing = Object.keys(this.tracking).filter(k => k.startsWith('DO' + year));
      let seqs = existing.map(k => {
        const m = k.match(/DO\d{4}-(\d+)/);
        return m ? parseInt(m[1],10) : 0;
      });
      const next = (seqs.length ? Math.max(...seqs) : 0) + 1;
      const seqStr = String(next).padStart(3,'0');
      return `DO${year}-${seqStr}`;
    },
    lookupJudul(kode){
      const found = this.stokMaster.find(s => s.kode === kode);
      return found ? found.judul : null;
    },
    addDO(){
      this.formErrors = [];
      if (!this.newOrder.nim) this.formErrors.push('NIM wajib diisi.');
      if (!this.newOrder.nama) this.formErrors.push('Nama wajib diisi.');
      if (!this.newOrder.ekspedisi) this.formErrors.push('Ekspedisi wajib dipilih.');
      if (!this.newOrder.paketKode) this.formErrors.push('Paket wajib dipilih.');
      if (this.formErrors.length) return;
      const nomor = this.newOrder.nomorDO || this.generateDONumber();
      const save = {
        nim: this.newOrder.nim,
        nama: this.newOrder.nama,
        ekspedisi: this.newOrder.ekspedisi,
        tanggalKirim: this.newOrder.tanggalKirim,
        paket: this.newOrder.paketKode,
        total: this.newOrder.total,
        status: this.newOrder.status,
        perjalanan: []
      };
      Vue.set(this.tracking, nomor, save);
      alert(`DO ${nomor} berhasil disimpan.`);
      this.resetForm();
    },
    resetForm(){
      this.newOrder = {
        nomorDO: this.generateDONumber(),
        nim: '',
        nama: '',
        ekspedisi: '',
        paketKode: '',
        tanggalKirim: (new Date()).toISOString().slice(0,10),
        total: 0,
        status: 'Dalam Proses'
      };
      this.paketDetail = null;
      this.formErrors = [];
    },
    toggleDetail(key){ this.activeDetail = this.activeDetail === key ? null : key; },
    deleteDO(key){ if (confirm(`Hapus DO ${key} ?`)) Vue.delete(this.tracking, key); },
    exportTracking(){ console.log('tracking export:', JSON.stringify(this.tracking, null, 2)); alert('Export tracking dicetak di console (F12).'); },
    clearLocalStorageConfirm(){
      if (confirm('Hapus data lokal (localStorage) untuk tracking? Tindakan ini tidak dapat dibatalkan.')) {
        localStorage.removeItem(STORAGE_KEY_TRACKING);
        this.tracking = {};
        alert('LocalStorage tracking direset.');
      }
    },
    goBack(){
      if (history.length > 1) history.back();
      else window.location.href = 'index.html';
    }
  }
});
