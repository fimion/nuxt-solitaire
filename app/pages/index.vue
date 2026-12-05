<script setup lang="ts">
useHead({
  title: "Nuxt Solitaire",
});

const games = useSolitaireGames();
</script>

<template>
  <main class="game-hub">
    <h1>Solitaire Games</h1>
    <ul class="game-list">
      <li v-for="game in games" :key="game.id" class="game-item">
        <NuxtLink :to="game.route" class="game-link">
          <span class="game-name">{{ game.name }}</span>
          <span class="game-description">{{ game.description }}</span>
        </NuxtLink>
      </li>
    </ul>
  </main>
</template>

<style scoped>
.game-hub {
  width: 100%;
  max-width: 780px;
  padding: 2rem 1rem;
  box-sizing: border-box;
  color: var(--color-white);
}

h1 {
  margin-top: 0;
  margin-bottom: 1.25rem;
}

.game-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.game-link {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1rem 1.25rem;
  border-radius: 0.5rem;
  background: rgba(0, 0, 0, 0.25);
  border: 2px solid rgba(255, 255, 255, 0.35);
  color: var(--color-white);
  text-decoration: none;
  box-shadow: var(--box-height-1);
  transition:
    transform 0.15s ease,
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.game-link:hover {
  transform: translateY(-1px);
  border-color: var(--color-white);
  background: rgba(0, 0, 0, 0.35);
}

.game-name {
  font-size: 1.2rem;
  font-weight: 700;
}

.game-description {
  opacity: 0.9;
}
</style>
