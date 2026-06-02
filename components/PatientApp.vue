<template>
  <div id="page-app" class="page app-layout">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <img src="logo.png" alt="StrokeCare Link" class="logo-img" />
        <h3 id="sidebar-username" style="font-size: 16px; font-weight: 600; color: #0f172a; margin-bottom: 4px;"></h3>
        <span id="sidebar-role" class="badge-role mt-2"></span>
      </div>
      <nav class="sidebar-nav">
        <a v-for="item in navItems" :key="item.path"
           href="#" class="nav-item" :data-path="item.path"
           @click.prevent="showSection(item.path)">
          <span class="nav-icon" v-html="item.icon"></span>
          <span>{{ item.label }}</span>
          <span v-if="item.path === 'notifications'" id="notif-badge" class="badge-notif hidden"></span>
        </a>
      </nav>
      <div class="sidebar-footer">
        <button class="btn-logout" @click="handleLogout">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg> Keluar
        </button>
      </div>
    </aside>

    <main class="main-content">

      <!-- DASHBOARD -->
      <section id="section-dashboard" class="section">
        <div class="section-header">
          <h1 class="section-title">Dashboard</h1>
          <p id="dashboard-welcome" class="section-subtitle"></p>
        </div>
        <div class="stats-grid" id="dashboard-stats"></div>
        <div class="two-col mt-6">
          <div class="card" id="dashboard-schedules-card">
            <div class="card-header">
              <h3>Jadwal Mendatang</h3>
              <p>Program latihan yang dijadwalkan</p>
            </div>
            <div class="card-content" id="dashboard-schedules-list"></div>
          </div>
          <div class="card" id="dashboard-notifs-card">
            <div class="card-header">
              <h3>Notifikasi Terbaru</h3>
              <p>Pengingat dan update terkini</p>
            </div>
            <div class="card-content" id="dashboard-notifs-list"></div>
          </div>
        </div>
        <div class="card mt-6">
          <div class="card-header">
            <h3>Latihan Terakhir</h3>
            <p>Riwayat sesi latihan terbaru</p>
          </div>
          <div class="card-content" id="dashboard-sessions-list"></div>
        </div>
        <div class="action-grid mt-6">
          <button class="btn-action" @click="showSection('monitoring')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:6px;">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>Mulai Latihan
          </button>
          <button class="btn-action btn-outline" @click="showSection('schedule')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:6px;">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>Atur Jadwal
          </button>
          <button class="btn-action btn-outline" @click="showSection('reports')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:6px;">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>Lihat Progress
          </button>
        </div>
      </section>

      <!-- PROFILE -->
      <section id="section-profile" class="section hidden">
        <div class="section-header">
          <h1 class="section-title">Profil Pasien</h1>
          <p class="section-subtitle">Kelola informasi data diri Anda</p>
        </div>
        <div class="two-col-profile">
          <div class="card">
            <div class="card-header"><h3>Informasi Akun</h3></div>
            <div class="card-content text-center">
              <div class="avatar-circle">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3b82f6"
                  stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <h2 id="profile-name-display" class="mt-3"></h2>
              <span id="profile-role-display" class="badge-role mt-2"></span>
              <div class="profile-info mt-4" id="profile-info-list"></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <h3>Data Pasien</h3>
              <p id="profile-edit-subtitle">Informasi lengkap pasien</p>
            </div>
            <div class="card-content">
              <div class="form-group"><label>Nama Lengkap</label><input id="profile-name-input" type="text" disabled /></div>
              <div class="form-group"><label>Email</label><input id="profile-email-input" type="email" disabled /></div>
              <div class="form-group"><label>Nomor WhatsApp</label><input id="profile-whatsapp-input" type="text" disabled /></div>
              <div class="form-group" id="profile-gender-group">
                <label>Jenis Kelamin</label>
                <select id="profile-gender-input" disabled>
                  <option value="">Belum diisi</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              <div class="form-group"><label>Tanggal Lahir</label><input id="profile-dob-input" type="date" disabled /></div>
              <div class="form-group"><label>Usia</label><input id="profile-age-input" type="text" disabled placeholder="-" /></div>
              <div class="flex gap-2" id="profile-btn-group">
                <button class="btn-primary" @click="toggleEditProfile">Edit Profil</button>
              </div>
            </div>
          </div>
        </div>
        <div class="card mt-6" id="rehab-program-card">
          <div class="card-header">
            <h3>Program Rehabilitasi</h3>
            <p>Jenis latihan yang direkomendasikan</p>
          </div>
          <div class="card-content">
            <div class="two-col-sm">
              <div class="info-box blue"><h4>Mengangkat Objek</h4><p>Latihan mengangkat lengan untuk meningkatkan kekuatan bahu dan siku</p></div>
              <div class="info-box blue"><h4>Ekstensi Siku</h4><p>Meluruskan siku dari posisi tekuk untuk pemulihan mobilitas lengan</p></div>
              <div class="info-box blue"><h4>Angkat Pergelangan Tangan</h4><p>Fleksi dan ekstensi pergelangan tangan untuk meningkatkan ROM</p></div>
              <div class="info-box blue"><h4>Membuka Tangan</h4><p>Latihan membuka dan menggenggam untuk fungsi jari pasca stroke</p></div>
            </div>
          </div>
        </div>
      </section>

      <!-- SCHEDULE -->
      <section id="section-schedule" class="section hidden">
        <div class="section-header flex-between">
          <div>
            <h1 class="section-title">Jadwal Latihan</h1>
            <p class="section-subtitle">Kelola jadwal program rehabilitasi</p>
          </div>
        </div>
        <div class="schedule-grid" id="schedule-list"></div>
        <div class="card mt-6">
          <div class="card-header"><h3>Tips Jadwal Latihan</h3></div>
          <div class="card-content">
            <ul class="tips-list">
              <li>• Lakukan latihan secara rutin sesuai jadwal yang telah ditentukan</li>
              <li>• Mulai dengan durasi pendek dan tingkatkan secara bertahap</li>
              <li>• Istirahat yang cukup di antara sesi latihan</li>
              <li>• Konsultasikan dengan dokter sebelum mengubah jadwal latihan</li>
            </ul>
          </div>
        </div>
        <!-- MODAL JADWAL -->
        <div id="modal-schedule" class="modal-overlay hidden">
          <div class="modal">
            <div class="modal-header">
              <h3>Tambah Jadwal Baru</h3>
              <p>Buat jadwal latihan rehabilitasi baru</p>
            </div>
            <div class="form-group">
              <label>Hari</label>
              <select id="sched-day">
                <option>Senin</option><option>Selasa</option><option>Rabu</option>
                <option>Kamis</option><option>Jumat</option><option>Sabtu</option><option>Minggu</option>
              </select>
            </div>
            <div class="form-group"><label>Waktu</label><input id="sched-time" type="time" value="09:00" /></div>
            <div class="form-group">
              <label>Jenis Latihan</label>
              <select id="sched-exercise">
                <option value="Mengangkat Objek">Mengangkat Objek</option>
                <option value="Ekstensi Siku">Ekstensi Siku</option>
                <option value="Angkat Pergelangan Tangan">Angkat Pergelangan Tangan</option>
                <option value="Membuka Tangan">Membuka Tangan</option>
              </select>
            </div>
            <div class="form-group"><label>Durasi (menit)</label><input id="sched-duration" type="number" value="30" min="15" max="120" /></div>
            <div class="flex gap-2">
              <button class="btn-primary" @click="handleAddSchedule">Simpan Jadwal</button>
              <button class="btn-outline" @click="closeScheduleModal">Batal</button>
            </div>
          </div>
        </div>
      </section>

      <!-- MONITORING -->
      <section id="section-monitoring" class="section hidden">
        <div class="section-header">
          <h1 class="section-title">Monitoring Latihan</h1>
          <p class="section-subtitle">Latihan dengan panduan AI real-time</p>
        </div>
        <div class="monitoring-grid">
          <div class="monitoring-camera-col">
            <div class="card">
              <div class="card-header flex-between">
                <div>
                  <h3>Kamera Monitoring</h3>
                  <p>Sistem akan mendeteksi gerakan Anda secara otomatis</p>
                </div>
                <span id="mon-status-badge" class="badge-outline">Nonaktif</span>
              </div>
              <div class="card-content">
                <div class="camera-box" id="camera-box">
                  <div id="camera-inactive">
                    <div class="camera-icon">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <circle cx="12" cy="13" r="4" />
                      </svg>
                    </div>
                    <p class="text-gray">Kamera belum aktif</p>
                    <p class="text-sm text-gray">Pilih jenis latihan dan klik Mulai</p>
                  </div>
                  <div id="camera-active" class="hidden camera-active-view">
                    <video id="video-feed" autoplay playsinline muted
                      style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1);"></video>
                    <canvas id="output-canvas"
                      style="position:absolute;inset:0;width:100%;height:100%;transform:scaleX(-1);"></canvas>
                    <div class="camera-overlay"></div>
                    <div class="camera-content">
                      <div class="camera-pulse">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                          stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                          <polygon points="23 7 16 12 23 17 23 7" />
                          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                      </div>
                      <p>Kamera Aktif - Tracking Gerakan</p>
                    </div>
                    <div class="rec-badge">
                      <svg width="10" height="10" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="white" /></svg>
                      REC
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="monitoring-side-col">
            <div class="card">
              <div class="card-header"><h3>Pengaturan</h3></div>
              <div class="card-content">
                <div class="form-group">
                  <label>Jenis Latihan</label>
                  <select id="mon-exercise-type" @change="handleExerciseChange($event.target.value)">
                    <option value="Mengangkat Objek">Mengangkat Objek</option>
                    <option value="Ekstensi Siku">Ekstensi Siku</option>
                    <option value="Angkat Pergelangan Tangan">Angkat Pergelangan Tangan</option>
                    <option value="Membuka Tangan">Membuka Tangan</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Waktu</label>
                  <div class="timer-display" id="mon-timer">00:00</div>
                </div>
                <div class="btn-stack" id="mon-btn-group">
                  <button class="btn-primary w-full" @click="handleMonStart">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none"
                      style="vertical-align:middle;margin-right:6px;">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>Mulai Latihan
                  </button>
                </div>
              </div>
            </div>
            <div class="card mt-4">
              <div class="card-header"><h3>Statistik Real-time</h3></div>
              <div class="card-content">
                <div class="stat-row"><span>Gerakan Terdeteksi</span><span id="mon-movements">0</span></div>
                <div class="stat-row green"><span>Benar</span><span id="mon-correct">0</span></div>
                <div class="stat-row red"><span>Salah</span><span id="mon-wrong">0</span></div>
                <div class="form-group mt-3">
                  <div class="flex-between text-sm mb-1"><span>Akurasi</span><span id="mon-accuracy">0%</span></div>
                  <div class="progress-bar">
                    <div class="progress-fill" id="mon-progress" style="width:0%"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="mon-feedback-box" class="card mt-4 hidden"></div>
        <div class="card mt-4">
          <div class="card-header"><h3>Panduan Latihan</h3></div>
          <div class="card-content">
            <div class="two-col-sm">
              <div>
                <h4 class="text-sm mb-2">Panduan Latihan:</h4>
                <ul class="tips-list" id="mon-exercise-guide">
                  <li>• Angkat lengan ke atas secara perlahan</li>
                  <li>• Pastikan siku menekuk saat mengangkat</li>
                  <li>• Turunkan lengan dengan terkontrol</li>
                </ul>
              </div>
              <div>
                <h4 class="text-sm mb-2">Saat Latihan:</h4>
                <ul class="tips-list">
                  <li>• Ikuti feedback yang diberikan sistem</li>
                  <li>• Lakukan gerakan dengan perlahan</li>
                  <li>• Jeda jika merasa lelah</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FEEDBACK -->
      <section id="section-feedback" class="section hidden">
        <div class="section-header">
          <h1 class="section-title">Feedback &amp; Evaluasi</h1>
          <p class="section-subtitle">Riwayat hasil latihan dan feedback sistem</p>
        </div>
        <div id="doctor-feedback-list" style="margin-bottom: 24px;"></div>
        <div id="feedback-list"></div>
        <div class="card mt-6" id="feedback-summary" style="display:none">
          <div class="card-header"><h3>Ringkasan Feedback</h3></div>
          <div class="card-content">
            <div class="three-col">
              <div class="info-box blue"><p class="text-sm text-gray">Total Sesi Latihan</p><p class="text-3xl" id="fb-total"></p></div>
              <div class="info-box green"><p class="text-sm text-gray">Rata-rata Skor</p><p class="text-3xl" id="fb-avg"></p></div>
              <div class="info-box purple"><p class="text-sm text-gray">Total Gerakan Benar</p><p class="text-3xl" id="fb-correct-total"></p></div>
            </div>
          </div>
        </div>
      </section>

      <!-- REPORTS -->
      <section id="section-reports" class="section hidden">
        <div class="section-header">
          <h1 class="section-title">Laporan &amp; Progress</h1>
        </div>
        <div class="stats-grid" id="reports-stats"></div>
        <div class="card mt-6" id="reports-table-card">
          <div class="card-header"><h3>Riwayat Sesi Latihan</h3></div>
          <div class="card-content overflow-x">
            <table class="data-table" id="reports-table">
              <thead>
                <tr>
                  <th>Tanggal</th><th>Latihan</th><th>Skor</th>
                  <th>Benar</th><th>Salah</th><th>Akurasi</th>
                </tr>
              </thead>
              <tbody id="reports-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- NOTIFICATIONS -->
      <section id="section-notifications" class="section hidden">
        <div class="section-header flex-between">
          <div>
            <h1 class="section-title" id="notif-title">Notifikasi</h1>
            <p class="section-subtitle">Pengingat dan update sistem</p>
          </div>
          <div class="flex gap-2">
            <button class="btn-primary" id="mark-all-btn" @click="handleMarkAllRead">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:4px;">
                <polyline points="20 6 9 17 4 12" />
              </svg>Tandai Semua
            </button>
          </div>
        </div>
        <div id="notif-list"></div>
        <div class="card mt-6">
          <div class="card-header"><h3>Pengaturan Notifikasi</h3></div>
          <div class="card-content">
            <div class="notif-setting"><div><p>Pengingat Jadwal Latihan</p><p class="text-sm text-gray">Notifikasi saat waktu latihan tiba</p></div><span class="badge-active">Aktif</span></div>
            <div class="notif-setting"><div><p>Notifikasi Hasil Latihan</p><p class="text-sm text-gray">Update setelah sesi latihan selesai</p></div><span class="badge-active">Aktif</span></div>
            <div class="notif-setting"><div><p>Progress Mingguan</p><p class="text-sm text-gray">Laporan perkembangan setiap minggu</p></div><span class="badge-active">Aktif</span></div>
          </div>
        </div>
      </section>

    </main>
  </div>
</template>

<script>
export default {
  name: 'PatientApp',
  data() {
    return {
      navItems: [
        { path: 'dashboard', label: 'Dashboard', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>' },
        { path: 'profile', label: 'Profil', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>' },
        { path: 'schedule', label: 'Jadwal', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>' },
        { path: 'monitoring', label: 'Monitoring', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>' },
        { path: 'feedback', label: 'Feedback', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>' },
        { path: 'reports', label: 'Laporan', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="10" /><line x1="18" y1="20" x2="18" y2="4" /><line x1="6" y1="20" x2="6" y2="16" /></svg>' },
        { path: 'notifications', label: 'Notifikasi', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>' },
      ]
    }
  },
  methods: {
    showSection(name) { if (typeof window.showSection === 'function') window.showSection(name); },
    handleLogout() { if (typeof window.handleLogout === 'function') window.handleLogout(); },
    toggleEditProfile() { if (typeof window.toggleEditProfile === 'function') window.toggleEditProfile(); },
    handleAddSchedule() { if (typeof window.handleAddSchedule === 'function') window.handleAddSchedule(); },
    closeScheduleModal() { if (typeof window.closeScheduleModal === 'function') window.closeScheduleModal(); },
    handleExerciseChange(val) { if (typeof window.handleExerciseChange === 'function') window.handleExerciseChange(val); },
    handleMonStart() { if (typeof window.handleMonStart === 'function') window.handleMonStart(); },
    handleMarkAllRead() { if (typeof window.handleMarkAllRead === 'function') window.handleMarkAllRead(); },
  }
}
</script>
