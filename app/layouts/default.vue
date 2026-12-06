<script setup lang="ts">
const route = useRoute();
const { $pwa } = useNuxtApp();
</script>

<template>
  <div class="solitaire-shell">
    <nav class="solitaire-nav" aria-label="Main navigation">
      <div class="nav-links">
        <NuxtLink to="/" class="brand">Nuxt Solitaire</NuxtLink>
        <NuxtLink v-if="route.path !== '/'" to="/" class="back-link">
          ← All Games
        </NuxtLink>
      </div>
      <div class="github">
        <a
          href="https://github.com/fimion/nuxt-solitaire/"
          target="_blank"
          rel="noopener noreferrer"
        >
          View on GitHub
        </a>
      </div>
    </nav>
    <div v-if="$pwa?.needRefresh" class="app-updated" role="status">
      <span>There is an update! Refresh to load the new version.</span>
      <button type="button" @click="$pwa.updateServiceWorker()">Refresh</button>
    </div>
    <div class="solitaire-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.solitaire-shell {
  display: flex;
  flex-flow: column nowrap;
  align-items: center;
  width: 100%;
  min-height: 100vh;
}

.solitaire-nav {
  display: flex;
  flex-flow: row wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  max-width: 780px;
  padding: 0.5rem 0.75rem;
  box-sizing: border-box;
  color: var(--color-white);
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.brand {
  font-weight: 700;
  font-size: 1.05rem;
}

.back-link {
  padding: 0.2rem 0.55rem;
  border-radius: 0.35rem;
  border: 1px solid rgba(255, 255, 255, 0.3);
  font-size: 0.9rem;
}

.back-link:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: var(--color-white);
}

.app-updated {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  width: 100%;
  max-width: 780px;
  padding: 0.5rem 0.75rem;
  box-sizing: border-box;
  background: rgba(0, 0, 0, 0.35);
  color: var(--color-white);
}

.solitaire-content {
  width: 100%;
  display: flex;
  flex-flow: column nowrap;
  align-items: center;
}

a,
a:hover,
a:visited,
a:focus,
a:active {
  color: var(--color-white);
  text-decoration: none;
}
</style>
