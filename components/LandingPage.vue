<template>
  <div id="page-landing" class="page">
    <!-- Navbar -->
    <div class="navbar">
      <div class="logo">
        <img src="logo.png" alt="StrokeCare Link" class="logo-img" />
      </div>
      <div class="nav-right">
        <a href="#" class="nav-link" @click.prevent="navigate('login')">Login</a>
        <a href="#" class="btn-small" @click.prevent="navigate('register')">Get Started</a>
      </div>
    </div>

    <!-- Hero Section -->
    <transition name="fade-up">
      <div class="hero" v-show="visible">
        <div class="badge">Smart Rehabilitation System</div>
        <h1 class="hero-title">Rehabilitasi Stroke Lebih Terpantau &amp; Terarah</h1>
        <p class="hero-desc">
          Sistem monitoring latihan pasien berbasis digital untuk membantu
          dokter dan pasien memantau perkembangan secara real-time.
        </p>
        <div class="hero-actions">
          <button class="btn-primary" @click="navigate('login')">Mulai Sekarang</button>
          <a href="#" class="btn-secondary" @click.prevent="navigate('register')">Daftar</a>
        </div>
      </div>
    </transition>

    <!-- Features -->
    <transition name="fade-up">
      <div class="features" v-show="visible">
        <div class="feature-card">
          <h3>Monitoring Real-Time</h3>
          <p>Tracking latihan pasien secara langsung</p>
        </div>
        <div class="feature-card">
          <h3>Jadwal Rehabilitasi</h3>
          <p>Pengaturan sesi latihan lebih rapi</p>
        </div>
        <div class="feature-card">
          <h3>Analisis Progress</h3>
          <p>Melihat perkembangan pasien secara otomatis</p>
        </div>
      </div>
    </transition>

    <!-- Footer -->
    <div class="footer">
      © 2026 StrokeCare Link. All rights reserved. |
      <a href="#" @click.prevent="openPrivacyModal" style="color: #64748b; text-decoration: underline;">Kebijakan Privasi</a>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LandingPage',
  data() {
    return {
      visible: false
    }
  },
  mounted() {
    // Trigger fade-up animation setelah komponen mounted
    setTimeout(() => { this.visible = true; }, 80);
  },
  methods: {
    navigate(page) {
      if (typeof window.navigate === 'function') {
        window.navigate(page);
      }
    },
    openPrivacyModal() {
      if (typeof window.openPrivacyModal === 'function') {
        window.openPrivacyModal();
      }
    }
  }
}
</script>

<style>
.fade-up-enter-active {
  transition: opacity 0.6s ease, transform 0.6s ease;
}
.fade-up-enter-from {
  opacity: 0;
  transform: translateY(24px);
}
.fade-up-enter-to {
  opacity: 1;
  transform: translateY(0);
}
</style>
