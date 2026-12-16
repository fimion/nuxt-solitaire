<script setup lang="ts">
import { computed } from "vue";
import { SUIT_RED, type CardRank, type CardSuit } from "../utils/constants";
import type { Card, EmptyCard } from "../utils/card";

defineOptions({
  name: "PlayingCard",
});

interface SymbolPos {
  x: number;
  y: number;
  transform: string;
}

const Pos = (x: number, y: number, flip?: boolean): SymbolPos => ({
  x,
  y,
  transform: flip ? "rotate(-180 50 75)" : "",
});

const L = {
  A: Pos(15, 20),
  D: Pos(15, 50),
  E: Pos(15, 65),
  F: Pos(65, 50, true),
  I: Pos(65, 20, true),
};
const C = {
  A: Pos(40, 20),
  B: Pos(40, 35),
  C: Pos(40, 45),
  E: Pos(40, 65),
  G: Pos(40, 45, true),
  H: Pos(40, 35, true),
  I: Pos(40, 20, true),
};
const R = {
  A: Pos(65, 20),
  D: Pos(65, 50),
  E: Pos(65, 65),
  F: Pos(15, 50, true),
  I: Pos(15, 20, true),
};

const DISPLAY_PATTERNS: Partial<Record<CardRank, SymbolPos[]>> = {
  A: [C.E],
  2: [C.A, C.I],
  3: [C.A, C.E, C.I],
  4: [L.A, L.I, R.A, R.I],
  5: [L.A, L.I, C.E, R.A, R.I],
  6: [L.A, L.E, L.I, R.A, R.E, R.I],
  7: [L.A, L.E, L.I, C.C, R.A, R.E, R.I],
  8: [L.A, L.E, L.I, C.C, C.G, R.A, R.E, R.I],
  9: [L.A, L.D, L.F, L.I, C.E, R.A, R.D, R.F, R.I],
  10: [L.A, L.D, L.F, L.I, C.B, C.H, R.A, R.D, R.F, R.I],
};

interface Props {
  card: Card | EmptyCard;
  isSelected: boolean;
  /** Enables pointer dragging (grab cursor + touch handling). Does not set the HTML draggable attribute. */
  draggable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  draggable: false,
});

const playingCard = computed<Card | null>(() =>
  props.card.isEmpty ? null : (props.card as Card),
);

const rank = computed<CardRank | undefined>(() => playingCard.value?.rank);
const suit = computed<CardSuit | undefined>(() => playingCard.value?.suit);
const faceUp = computed<boolean>(() => playingCard.value?.faceUp ?? false);
const readableName = computed<string>(
  () => playingCard.value?.readableName ?? "",
);
const cardId = computed<string>(() => playingCard.value?.card ?? "");

const symbols = computed<SymbolPos[]>(() =>
  rank.value ? (DISPLAY_PATTERNS[rank.value] ?? []) : [],
);

const isFaceCard = computed<boolean>(() =>
  rank.value ? ["J", "Q", "K"].includes(rank.value) : false,
);

const color = computed<"red" | "black">(() =>
  suit.value && SUIT_RED.has(suit.value) ? "red" : "black",
);
</script>

<template>
  <button
    class="card"
    v-bind="$attrs"
    :class="{
      'face-up': faceUp,
      'face-down': !faceUp,
      selected: isSelected,
      draggable: props.draggable && faceUp,
    }"
    :aria-label="faceUp ? readableName : 'Face down card'"
  >
    <BaseSvg>
      <!-- eslint-disable vue/attribute-hyphenation -->
      <g v-if="faceUp && suit && rank">
        <g class="upper corner">
          <text
            x="10"
            y="17"
            text-anchor="middle"
            class="upper corner"
            :class="color"
          >
            {{ rank }}
          </text>
          <use :xlink:href="'#' + suit" x="5" y="20" height="10" width="10" />
        </g>
        <g class="lower-corner" transform="rotate(-180 50 75)">
          <text
            x="10"
            y="17"
            text-anchor="middle"
            class="lower corner"
            :class="color"
          >
            {{ rank }}
          </text>
          <use :xlink:href="'#' + suit" x="5" y="20" height="10" width="10" />
        </g>
        <g class="symbol-pattern">
          <template v-if="isFaceCard">
            <use :xlink:href="'#' + suit" x="5" y="30" height="90" width="90" />
            <text
              v-if="suit === 'C'"
              x="40"
              y="60"
              textLength="20"
              lengthAdjust="spacingAndGlyphs"
              class="face-card club"
            >
              {{ rank }}
            </text>
            <text
              v-else
              x="40"
              y="90"
              textLength="20"
              lengthAdjust="spacingAndGlyphs"
              class="face-card"
            >
              {{ rank }}
            </text>
          </template>
          <template v-else>
            <use
              v-for="pos in symbols"
              :key="cardId + pos.x + pos.y + pos.transform + 'symbol-use'"
              :xlink:href="'#' + suit"
              :x="pos.x"
              :y="pos.y"
              :transform="pos.transform"
              height="20"
              width="20"
            />
          </template>
        </g>
      </g>
    </BaseSvg>
  </button>
</template>

<style scoped>
.card {
  border: var(--color-card-border) solid var(--card-border-width);
  border-radius: var(--card-border-radius);
  width: 100%;
  max-width: var(--card-max-width);
  max-height: var(--card-height);
  aspect-ratio: var(--card-aspect-ratio);
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  line-height: 0;
  height: 100%;
  padding: 0;
  margin: 0;
  position: relative;
  transition:
    box-shadow 0.2s ease,
    filter 0.2s ease,
    border-color 0.2s ease;
}

.card.draggable {
  cursor: grab;
  /* Pointer drags must survive touch gestures: without this the browser
     claims the pointer for page scrolling and cancels the drag. */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.card.draggable:active {
  cursor: grabbing;
}

.card[disabled] {
  cursor: default;
}

.card:focus {
  outline: none;
  box-shadow: 0 0 3px 2px var(--color-focus);
}

.symbol-pattern {
  font-size: 30px;
  line-height: 30px;
}

.card.selected {
  border-color: var(--color-selected-border);
  box-shadow: var(--box-height-3);
}

.card::before {
  display: block;
  pointer-events: none;
  z-index: 5;
  background: var(--color-selected);
  height: 100%;
  width: 100%;
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.card.selected::before {
  opacity: 1;
}

text {
  user-select: none;
}

.face-up {
  background: var(--color-white);
}

.face-down {
  background: var(--card-back);
}

.red {
  fill: var(--color-red);
}

.black {
  fill: var(--color-black);
}

.corner {
  font-size: 22px;
}

@media screen and (min-width: 768px) {
  .corner {
    font-size: 18px;
  }
}

.face-card {
  fill: var(--color-white);
  font-size: 50px;
}

.face-card.club {
  font-size: 30px;
}
</style>
