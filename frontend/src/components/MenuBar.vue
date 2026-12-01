<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const loading = ref(false);
const displayName = computed(() => {
  const user = Utils.getStore("user");
  if (!user) {
    return "";
  }
  return [user.fName, user.lName].filter(Boolean).join(" ");
});

async function signOut() {
  loading.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Local session is cleared even when the server cannot be reached.
  }
  Utils.removeItem("user");
  window.dispatchEvent(new CustomEvent("user-logged-out"));
  await router.push({ name: "login" });
}
</script>

<template>
  <v-app-bar color="surface" flat>
    <span class="text-body-1">{{ displayName }}</span>
    <v-spacer />
    <v-btn variant="text" color="secondary" :loading="loading" @click="signOut">Sign out</v-btn>
  </v-app-bar>
</template>
