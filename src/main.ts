import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource-variable/space-grotesk'
import './styles/main.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'

// Pinia first: the router guard uses the game store on the initial navigation.
createApp(App).use(createPinia()).use(router).mount('#app')
