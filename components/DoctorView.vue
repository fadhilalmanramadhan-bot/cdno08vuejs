<template>
  <div id="page-doctor" class="page">
    <div class="doctor-wrapper" style="max-width: 1200px; margin: 0 auto; padding: 32px 20px;">
      <div class="doctor-logo-container" style="text-align: center; margin-bottom: 40px;">
        <img src="logo.png" alt="StrokeCare Link" class="logo-img" style="height: 80px;" />
      </div>

      <div class="doctor-header flex-between mb-6">
        <div>
          <h1 style="font-size: 28px; font-weight: 700; margin-bottom: 4px;">Dashboard Dokter</h1>
          <p class="text-gray" style="font-size: 14px;">Monitoring progress pasien, input jadwal, dan input feedback latihan</p>
        </div>
        <button class="btn-outline" @click="handleLogout" style="display: flex; align-items: center; gap: 8px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>Keluar
        </button>
      </div>

      <div class="stats-grid" id="doctor-stats"></div>

      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-top: 24px;">
        <!-- Kiri: Daftar Pasien -->
        <div>
          <h2 class="mb-3" style="font-size: 20px; font-weight: 600;">Daftar Pasien</h2>
          <div id="doctor-patient-list" style="display: flex; flex-direction: column; gap: 12px;"></div>
        </div>

        <!-- Kanan: Form Input -->
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <!-- Input Jadwal -->
          <div class="card">
            <div class="card-header">
              <h3 style="font-size: 15px; font-weight: 600; margin-bottom: 2px;">Input Jadwal Pasien</h3>
              <p style="font-size: 12px; color: #64748b;">Jadwal yang dibuat dokter akan tampil di akun pasien.</p>
            </div>
            <div class="card-content">
              <div class="form-group"><label>Pilih Pasien</label><select id="doc-sched-patient"></select></div>
              <div class="form-group">
                <label>Hari</label>
                <select id="doc-sched-day">
                  <option value="Senin">Senin</option><option value="Selasa">Selasa</option>
                  <option value="Rabu">Rabu</option><option value="Kamis">Kamis</option>
                  <option value="Jumat">Jumat</option><option value="Sabtu">Sabtu</option>
                  <option value="Minggu">Minggu</option>
                </select>
              </div>
              <div class="form-group"><label>Waktu</label><input id="doc-sched-time" type="time" value="09:00" /></div>
              <div class="form-group">
                <label>Jenis Latihan</label>
                <select id="doc-sched-exercise">
                  <option value="Mengangkat Objek">Mengangkat Objek</option>
                  <option value="Ekstensi Siku">Ekstensi Siku</option>
                  <option value="Angkat Pergelangan Tangan">Angkat Pergelangan Tangan</option>
                  <option value="Membuka Tangan">Membuka Tangan</option>
                </select>
              </div>
              <div class="form-group"><label>Durasi Latihan (menit)</label><input id="doc-sched-duration" type="number" value="30" /></div>
              <button class="btn-primary w-full" @click="handleDocAddSchedule">Simpan Jadwal</button>
            </div>
          </div>

          <!-- Input Feedback -->
          <div class="card">
            <div class="card-header">
              <h3 style="font-size: 15px; font-weight: 600; margin-bottom: 2px;">Input Feedback Latihan</h3>
              <p style="font-size: 12px; color: #64748b;">Feedback dokter akan tampil di menu Feedback pasien.</p>
            </div>
            <div class="card-content">
              <div class="form-group"><label>Pilih Pasien</label><select id="doc-feedback-patient"></select></div>
              <div class="form-group">
                <label>Feedback Dokter</label>
                <textarea id="doc-feedback-text" rows="3"
                  placeholder="Contoh: Gerakan pasien sudah lebih stabil. Lanjutkan latihan siku 3 kali seminggu."></textarea>
              </div>
              <button class="btn-primary w-full" @click="handleDocAddFeedback">Kirim Feedback</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL DETAIL PASIEN -->
    <div id="modal-doc-patient" class="modal-overlay hidden">
      <div class="modal" style="max-width: 900px; width: 95%;">
        <div class="modal-header flex-between mb-4">
          <div>
            <h2 id="doc-patient-name" style="font-size: 24px; font-weight: 700;">Detail Laporan Pasien</h2>
            <p class="text-sm text-gray" id="doc-patient-sub">Memuat data...</p>
          </div>
          <button class="btn-outline" @click="closeDocPatientModal">Tutup</button>
        </div>
        <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
          <div class="stats-grid mb-6" id="doc-patient-stats"></div>
          <div class="card">
            <div class="card-header"><h3>Riwayat Sesi Latihan</h3></div>
            <div class="card-content overflow-x">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tanggal</th><th>Latihan</th><th>Skor</th>
                    <th>Benar</th><th>Salah</th><th>Akurasi</th>
                  </tr>
                </thead>
                <tbody id="doc-patient-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'DoctorView',
  methods: {
    handleLogout() { if (typeof window.handleLogout === 'function') window.handleLogout(); },
    handleDocAddSchedule() { if (typeof window.handleDocAddSchedule === 'function') window.handleDocAddSchedule(); },
    handleDocAddFeedback() { if (typeof window.handleDocAddFeedback === 'function') window.handleDocAddFeedback(); },
    closeDocPatientModal() { if (typeof window.closeDocPatientModal === 'function') window.closeDocPatientModal(); },
  }
}
</script>
