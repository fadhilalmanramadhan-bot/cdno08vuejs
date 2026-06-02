<template>
  <div id="page-login" class="page auth-wrapper">
    <div class="auth-center">
      <div class="auth-header">
        <img src="logo.png" alt="StrokeCare Link" class="logo-img" />
        <p>Sistem Monitoring Rehabilitasi Pasien Stroke</p>
      </div>
      <transition name="slide-in">
        <div class="card" v-show="visible">
          <div class="card-header">
            <h2>Masuk ke Akun</h2>
            <p>Masukkan kredensial Anda untuk melanjutkan</p>
          </div>
          <div class="card-content">
            <div class="form-group">
              <label for="login-email">Email</label>
              <input id="login-email" type="email" placeholder="nama@example.com" />
            </div>
            <div class="form-group">
              <label for="login-password">Password</label>
              <input id="login-password" type="password" placeholder="••••••••" />
            </div>
            <div class="form-group">
              <label for="login-role">Login sebagai</label>
              <select id="login-role">
                <option value="patient">Pasien</option>
                <option value="doctor">Dokter</option>
              </select>
            </div>

            <button class="btn-primary w-full" id="btn-login-submit" @click="handleLogin">Masuk</button>
            <p class="text-center text-sm mt-3">
              Belum punya akun?
              <a href="#" @click.prevent="navigate('register')">Daftar di sini</a>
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
  name: 'LoginView',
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
    handleLogin() {
      if (typeof window.handleLogin === 'function') window.handleLogin();
    }
  }
}
</script>

<style>
.slide-in-enter-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}
.slide-in-enter-from {
  opacity: 0;
  transform: translateY(20px);
}
.slide-in-enter-to {
  opacity: 1;
  transform: translateY(0);
}
</style>
