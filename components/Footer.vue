<template>
  <div class="footer">
    © 2026 StrokeCare Link. All rights reserved. |
    <a href="#" @click.prevent="openPrivacyModal" style="color: #64748b; text-decoration: underline;">Kebijakan Privasi</a>
  </div>
</template>

<script>
export default {
  name: 'Footer',
  methods: {
    openPrivacyModal() {
      if (typeof window.openPrivacyModal === 'function') window.openPrivacyModal();
    }
  }
}
</script>
