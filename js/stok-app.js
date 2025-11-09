const STORAGE_KEY_STOK = 'sitta_stok_v1';

new Vue({
  el: '#app',
  data: {
    upbjjList: window.dataBahan.upbjjList.slice(),
    kategoriList: window.dataBahan.kategoriList.slice(),
    stok: [], // akan diisi di created()
    paket: window.dataBahan.paket,
    filters: { upbjj: '', kategori: '', stokCondition: '' },
    sort: { field: '', direction: 'asc' },
    form: { kode: '', judul: '', kategori: '', upbjj: '', lokasiRak: '', harga: 0, qty: 0, safety: 0, catatanHTML: '' },
    editingIndex: null,
    formErrors: []
  },
  computed: {
    dependentKategoriOptions() {
      if (!this.filters.upbjj) return this.kategoriList;
      const set = new Set();
      this.stok.forEach(i => { if (i.upbjj === this.filters.upbjj) set.add(i.kategori); });
      return Array.from(set).length ? Array.from(set) : this.kategoriList;
    },
    filteredSortedStok() {
      let result = this.stok.slice();
      if (this.filters.upbjj) result = result.filter(i => i.upbjj === this.filters.upbjj);
      if (this.filters.kategori) result = result.filter(i => i.kategori === this.filters.kategori);
      if (this.filters.stokCondition === 'lessSafety') result = result.filter(i => i.qty < i.safety && i.qty > 0);
      else if (this.filters.stokCondition === 'zero') result = result.filter(i => i.qty === 0);
      if (this.sort.field) {
        const f = this.sort.field; const dir = this.sort.direction === 'asc' ? 1 : -1;
        result.sort((a,b)=>{
          let va = a[f], vb = b[f];
          if (typeof va === 'string') va = va.toLowerCase();
          if (typeof vb === 'string') vb = vb.toLowerCase();
          if (va < vb) return -1 * dir;
          if (va > vb) return 1 * dir;
          return 0;
        });
      }
      return result;
    }
  },
  watch: {
    'filters.upbjj'(newVal){ 
      if (!newVal) this.filters.kategori = '';
      else if (!this.dependentKategoriOptions.includes(this.filters.kategori)) this.filters.kategori = '';
      console.log('Watcher: filters.upbjj ->', newVal);
    },
    stok: {
      handler(newVal){
        const needReorder = newVal.filter(i => i.qty <= i.safety).length;
        if (needReorder > 0) console.log('Watcher: Ada', needReorder, 'item yang perlu diperhatikan (qty <= safety).');
        // autosave ke localStorage
        try{
          localStorage.setItem(STORAGE_KEY_STOK, JSON.stringify(newVal));
        } catch(e){ console.warn('Gagal menyimpan ke localStorage', e); }
      },
      deep: true
    }
  },
  created(){
    // muat dari localStorage jika ada, jika tidak gunakan window.dataBahan
    try{
      const saved = localStorage.getItem(STORAGE_KEY_STOK);
      if (saved) {
        this.stok = JSON.parse(saved);
      } else {
        this.stok = JSON.parse(JSON.stringify(window.dataBahan.stok));
      }
    } catch(e){
      console.warn('Error membaca localStorage, gunakan data default', e);
      this.stok = JSON.parse(JSON.stringify(window.dataBahan.stok));
    }
  },
  methods: {
    resetFilters(){
      this.filters.upbjj = '';
      this.filters.kategori = '';
      this.filters.stokCondition = '';
      this.sort.field = '';
      this.sort.direction = 'asc';
    },
    startEdit(idx){
      const original = this.filteredSortedStok[idx];
      const realIndex = this.stok.findIndex(s => s.kode === original.kode);
      this.editingIndex = realIndex;
      this.form = JSON.parse(JSON.stringify(this.stok[realIndex]));
    },
    cancelEdit(){ this.editingIndex = null; this.clearForm(); this.formErrors = []; },
    saveItem(){
      this.formErrors = [];
      if (!this.form.kode) this.formErrors.push('Kode wajib diisi.');
      if (!this.form.judul) this.formErrors.push('Judul wajib diisi.');
      if (!this.form.kategori) this.formErrors.push('Kategori wajib diisi.');
      if (!this.form.upbjj) this.formErrors.push('UT-Daerah wajib diisi.');
      if (this.form.qty < 0) this.formErrors.push('Qty tidak boleh negatif.');
      if (this.form.safety < 0) this.formErrors.push('Safety tidak boleh negatif.');
      if (this.form.harga < 0) this.formErrors.push('Harga tidak boleh negatif.');
      const exists = this.stok.some((s, idx)=> s.kode === this.form.kode && idx !== this.editingIndex);
      if (exists) this.formErrors.push('Kode sudah ada. Gunakan kode unik.');
      if (this.formErrors.length) return;
      if (this.editingIndex === null) {
        this.stok.push(JSON.parse(JSON.stringify(this.form)));
        this.clearForm();
      } else {
        Vue.set(this.stok, this.editingIndex, JSON.parse(JSON.stringify(this.form)));
        this.editingIndex = null;
      }
    },
    clearForm(){
      this.form = { kode: '', judul: '', kategori: '', upbjj: '', lokasiRak: '', harga: 0, qty: 0, safety: 0, catatanHTML: '' };
    },
    confirmDelete(idxFilterList){
      const item = this.filteredSortedStok[idxFilterList];
      if (!item) return;
      if (confirm(`Hapus item ${item.kode} - ${item.judul}?`)) {
        const realIndex = this.stok.findIndex(s => s.kode === item.kode);
        if (realIndex >= 0) this.stok.splice(realIndex,1);
      }
    },
    exportJSON(){
      console.log('stok export:', JSON.stringify(this.stok, null, 2));
      alert('Export JSON dicetak di console (F12).');
    },
    clearLocalStorageConfirm(){
      if (confirm('Hapus data lokal (localStorage) untuk stok? Tindakan ini tidak dapat dibatalkan.')) {
        localStorage.removeItem(STORAGE_KEY_STOK);
        // reload data default
        this.stok = JSON.parse(JSON.stringify(window.dataBahan.stok));
        alert('LocalStorage stok direset.');
      }
    },
    goBack(){
      // navigasi kembali — jika tidak ada history, arahkan ke index
      if (history.length > 1) history.back();
      else window.location.href = 'index.html';
    }
  }
});
