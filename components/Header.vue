<template>
  <div class="navbar">
    <div class="logo">
      <img src="logo.png" alt="StrokeCare Link" class="logo-img" />
    </div>
    <div class="nav-right">
      <a href="#" class="nav-link" @click.prevent="navigate('login')">Login</a>
      <a href="#" class="btn-small" @click.prevent="navigate('register')">Get Started</a>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Header',
  methods: {
    navigate(page) {
      if (typeof window.navigate === 'function') {
        window.navigate(page);
      }
    }
  }
}
</script>
