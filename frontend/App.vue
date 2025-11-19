<template>
  <div class="container">
    <div class="section">
      <h2>Нагрузочный тест</h2>

      <label>Количество запросов</label>
      <input v-model.number="requestsCount" type="number" placeholder="например, 100" />

      <label>Задержка между запросами (мс)</label>
      <input v-model.number="delayMs" type="number" placeholder="например, 200" />

      <button @click="startTest" :disabled="isRunning">
        {{ isRunning ? "Идёт тест..." : "Старт нагрузочного теста" }}
      </button>

      <div class="stats">
        <p>Отправлено: <span>{{ sent }}</span></p>
        <p>Успешно: <span>{{ success }}</span></p>
        <p>Ошибок: <span>{{ error }}</span></p>
        <p>Время работы: <span>{{ elapsedTime }}</span> сек</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue"

const requestsCount = ref(100)
const delayMs = ref(0)

const sent = ref(0)
const success = ref(0)
const error = ref(0)
const elapsedTime = ref(0)

const isRunning = ref(false)
let timer = null

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const startTest = async () => {
  if (isRunning.value) return

  // сброс
  sent.value = 0
  success.value = 0
  error.value = 0
  elapsedTime.value = 0

  isRunning.value = true
  const start = Date.now()

  // timer
  timer = setInterval(() => {
    elapsedTime.value = ((Date.now() - start) / 1000).toFixed(1)
  }, 100)

  for (let i = 0; i < requestsCount.value; i++) {
    sent.value++

    fetch("/items")
      .then((r) => {
        if (r.ok) success.value++
        else error.value++
      })
      .catch(() => error.value++)

    if (delayMs.value > 0) {
      await wait(delayMs.value)
    }
  }

  isRunning.value = false
  clearInterval(timer)
}
</script>

<style>
*{
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
.container {
  width: 500px;
  height: 100vh;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  font-family: Arial, sans-serif;
}
.section{
  padding: 20px;
  border: 1px solid black;
}
label, p{
  padding: 10px 0;
}

input, button {
  width: 100%;
  padding: 10px;
  margin: 10px 0;
  font-size: 16px;
}
.stats {
  margin-top: 20px;
  font-size: 18px;
}
</style>

