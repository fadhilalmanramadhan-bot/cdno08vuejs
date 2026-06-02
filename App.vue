<template>
  <!-- App.vue: Root komponen yang mengontrol halaman mana yang ditampilkan -->
  <!-- HTML asli di index.html tetap berfungsi normal; komponen .vue ini sebagai referensi dokumentasi -->
  <div>
    <sc-toast-container />
  </div>
</template>

<script>
/**
 * App.vue — Root Vue Component untuk StrokeCare Link
 *
 * Catatan arsitektur:
 * - Karena proyek ini menggunakan Vue 3 via CDN (tanpa Vite/build step),
 *   file .vue ini bersifat dokumentasi & referensi komponen.
 * - Logika navigasi halaman (navigate, showSection) tetap dikendalikan oleh app.js.
 * - Vue menambahkan lapisan reaktif di atas: toast, animasi, state sync.
 *
 * Komponen yang tersedia di folder components/:
 *   - LandingPage.vue  → halaman utama
 *   - Header.vue       → navbar landing
 *   - Footer.vue       → footer landing
 *   - LoginView.vue    → halaman login
 *   - RegisterView.vue → halaman register
 *   - PatientApp.vue   → dashboard pasien + sidebar
 *   - DoctorView.vue   → dashboard dokter
 */
export default {
  name: 'App',
}
</script>
