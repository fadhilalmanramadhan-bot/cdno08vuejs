<template>
  <div id="page-register" class="page auth-wrapper">
    <div class="auth-center">
      <div class="auth-header">
        <img src="logo.png" alt="StrokeCare Link" class="logo-img" />
        <p>Sistem Monitoring Rehabilitasi Pasien Stroke</p>
      </div>
      <transition name="slide-in">
        <div class="card" v-show="visible">
          <div class="card-header">
            <h2>Buat Akun Baru</h2>
            <p>Daftar untuk memulai rehabilitasi</p>
          </div>
          <div class="card-content">
            <div class="form-group">
              <label for="reg-name">Nama Lengkap</label>
              <input id="reg-name" type="text" placeholder="Nama Anda" />
            </div>
            <div class="form-group">
              <label for="reg-email">Email</label>
              <input id="reg-email" type="email" placeholder="nama@example.com" />
            </div>
            <div class="form-group">
              <label for="reg-password">Password</label>
              <input id="reg-password" type="password" placeholder="••••••••" />
            </div>
            <div class="form-group">
              <label for="reg-whatsapp">Nomor WhatsApp</label>
              <input id="reg-whatsapp" type="text" placeholder="08..." />
            </div>
            <div class="form-group" id="reg-gender-group">
              <label for="reg-gender">Jenis Kelamin</label>
              <select id="reg-gender">
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 4px;" id="reg-dob-group">
              <label for="reg-dob">Tanggal Lahir Pasien</label>
              <input id="reg-dob" type="date" />
            </div>
            <p id="reg-dob-help" style="font-size:12px; color:#64748b; margin-bottom:16px;">
              Tanggal lahir digunakan untuk menghitung usia pasien secara otomatis.
            </p>
            <div class="form-group">
              <label for="reg-role">Role</label>
              <select id="reg-role">
                <option value="patient">Pasien</option>
                <option value="doctor">Dokter/Fisioterapis</option>
              </select>
            </div>

            <button class="btn-primary w-full" id="btn-reg-submit" @click="handleRegister">Daftar</button>
            <p class="text-center text-sm mt-3">
              Sudah punya akun?
              <a href="#" @click.prevent="navigate('login')">Masuk di sini</a>
            </p>
            <div class="text-center mt-6">
              <button class="btn-ribbon" @click="navigate('landing')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                  stroke-linecap="round" stroke-linejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script>
export default {
  name: 'RegisterView',
  data() {
    return { visible: false }
  },
  mounted() {
    setTimeout(() => { this.visible = true; }, 80);
  },
  methods: {
    navigate(page) {
      if (typeof window.navigate === 'function') window.navigate(page);
    },
    handleRegister() {
      if (typeof window.handleRegister === 'function') window.handleRegister();
    }
  }
}
</script>
