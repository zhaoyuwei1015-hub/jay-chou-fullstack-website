<template>
  <span class="sun-child-label" aria-hidden="true">
    <span class="sun-child-label__paper">
      <span class="sun-child-label__english">
        <span class="sun-child-label__children">
          <strong>Children</strong>
          <small>of the</small>
        </span>
        <span class="sun-child-label__sun">
          <strong>Sun</strong>
        </span>
        <svg
          class="sun-child-label__swash"
          viewBox="0 0 170 82"
          fill="none"
        >
          <path
            d="M28 49C47 7 94 4 112 24C126 39 103 61 76 60C44 59 22 40 34 21C45 4 83 5 101 25C113 39 105 55 91 63C119 54 145 42 164 25"
          />
        </svg>
      </span>

      <span class="sun-child-label__chinese">太陽之子</span>

      <span class="sun-child-label__credits">
        <span class="sun-child-label__logos">
          <span class="sun-child-label__jvr">
            <strong>JVR</strong>
            <small>MUSIC</small>
          </span>
          <span class="sun-child-label__universal">
            <svg viewBox="0 0 50 50" fill="none">
              <circle cx="25" cy="25" r="15.5" />
              <path d="M12 25h26M25 12v26M16 17c6 7 12 11 20 13M16 34c6-7 12-11 20-13" />
            </svg>
            <span>
              <small>UNIVERSAL</small>
              <em>環球音樂</em>
            </span>
          </span>
        </span>

        <span class="sun-child-label__artist">
          <strong>周杰倫</strong>
          <small>JAY CHOU</small>
        </span>
      </span>

      <span class="sun-child-label__legal">
        <span>℗ &amp; © 2026 JVR Music International Ltd.</span>
        <span>Exclusively licensed to Universal Music Ltd.</span>
        <span>All rights of the producer and of the owner of the work</span>
        <span>reproduced reserved. Unauthorized copying, hiring, lending,</span>
        <span>public performance and broadcasting of this sound</span>
        <span>recording prohibited. Manufactured and</span>
        <span>printed in Taiwan.</span>
        <strong>111017 5737275</strong>
      </span>
    </span>
  </span>
</template>

<style scoped>
.sun-child-label {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  display: block;
  width: 67%;
  aspect-ratio: 1;
  border-radius: 50%;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.2),
    0 2px 10px rgba(0, 0, 0, 0.48);
  container-type: inline-size;
  color: #171716;
  font-family: "Times New Roman", "Songti SC", serif;
  text-rendering: geometricPrecision;
  transform: translate(-50%, -50%);
}

.sun-child-label__paper {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: inherit;
  background:
    radial-gradient(circle at 42% 32%, rgba(255, 255, 255, 0.94), transparent 48%),
    linear-gradient(145deg, #f8f8f6, #e8e8e6 76%, #dededb);
  box-shadow:
    inset 0 0 4.5cqw rgba(255, 255, 255, 0.78),
    inset 0 0 0 0.45cqw rgba(255, 255, 255, 0.4),
    inset 0 0 5.5cqw rgba(12, 12, 12, 0.08);
}

.sun-child-label__paper::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: none;
  content: "";
  pointer-events: none;
}

.sun-child-label__english {
  position: absolute;
  top: 7.5%;
  left: 50%;
  display: flex;
  width: 76%;
  align-items: center;
  justify-content: center;
  gap: 2.3cqw;
  transform: translateX(-50%);
  font-family: Baskerville, "Palace Script MT", "Times New Roman", serif;
  line-height: 0.82;
  white-space: nowrap;
}

.sun-child-label__children {
  position: relative;
  z-index: 1;
  display: grid;
  margin-top: 2.2cqw;
  justify-items: end;
}

.sun-child-label__children strong {
  font-size: 5.7cqw;
  font-style: italic;
  font-weight: 400;
  letter-spacing: -0.055em;
}

.sun-child-label__children small {
  margin: -0.4cqw 1.8cqw 0 0;
  font-size: 2.75cqw;
  letter-spacing: 0.02em;
}

.sun-child-label__sun {
  position: relative;
  z-index: 2;
}

.sun-child-label__sun strong {
  display: block;
  font-family: Baskerville, "Times New Roman", serif;
  font-size: 7.1cqw;
  font-style: italic;
  font-weight: 400;
  transform: skewX(-8deg);
}

.sun-child-label__swash {
  position: absolute;
  z-index: 0;
  top: 0.8cqw;
  left: 8.5cqw;
  width: 15cqw;
  overflow: visible;
  opacity: 0.52;
  pointer-events: none;
  transform: rotate(-5deg);
}

.sun-child-label__swash path {
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 0.75;
}

.sun-child-label__chinese {
  position: absolute;
  top: 23.5%;
  left: 50%;
  font-family: "Songti SC", "STSong", "SimSun", serif;
  font-size: 9cqw;
  letter-spacing: 0.3em;
  line-height: 1;
  white-space: nowrap;
  transform: translateX(-50%);
}

.sun-child-label__credits {
  position: absolute;
  top: 42%;
  right: 7.5%;
  left: 10%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sun-child-label__logos {
  display: grid;
  justify-items: start;
  gap: 2.2cqw;
}

.sun-child-label__jvr {
  display: flex;
  align-items: flex-end;
  gap: 0.9cqw;
  transform: skew(-9deg);
}

.sun-child-label__jvr strong {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 6.1cqw;
  font-weight: 900;
  letter-spacing: -0.19em;
  line-height: 0.75;
}

.sun-child-label__jvr small {
  font-family: Arial, sans-serif;
  font-size: 1.35cqw;
  letter-spacing: 0.02em;
  writing-mode: vertical-rl;
}

.sun-child-label__universal {
  display: flex;
  align-items: center;
  gap: 1.2cqw;
}

.sun-child-label__universal svg {
  width: 5.1cqw;
  height: 5.1cqw;
}

.sun-child-label__universal circle,
.sun-child-label__universal path {
  stroke: currentColor;
  stroke-width: 1.4;
}

.sun-child-label__universal > span {
  display: grid;
  gap: 0.5cqw;
}

.sun-child-label__universal small {
  font-family: Georgia, serif;
  font-size: 1.4cqw;
  letter-spacing: 0.05em;
}

.sun-child-label__universal em {
  font-family: "Songti SC", "STSong", serif;
  font-size: 1.9cqw;
  font-style: normal;
  letter-spacing: 0.14em;
}

.sun-child-label__artist {
  display: grid;
  justify-items: center;
}

.sun-child-label__artist strong {
  font-family: "Songti SC", "STSong", "SimSun", serif;
  font-size: 7cqw;
  font-weight: 400;
  letter-spacing: 0.26em;
  line-height: 1;
  white-space: nowrap;
}

.sun-child-label__artist small {
  margin-top: 2cqw;
  font-family: "Times New Roman", serif;
  font-size: 2.35cqw;
  letter-spacing: 0.13em;
}

.sun-child-label__legal {
  position: absolute;
  top: 69%;
  right: 10%;
  left: 10%;
  display: grid;
  justify-items: center;
  font-family: "Times New Roman", "Songti SC", serif;
  font-size: 2.85cqw;
  font-weight: 500;
  line-height: 1.12;
  text-align: center;
}

.sun-child-label__legal span {
  white-space: nowrap;
}

.sun-child-label__legal strong {
  margin-top: 1.5cqw;
  font-size: 2.95cqw;
  font-weight: 400;
  letter-spacing: 0.1em;
}
</style>
